import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { franchiseAuthService } from "./_core/franchiseAuth";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { FRANCHISE_COOKIE_NAME } from "../shared/const";
import {
  getFranchiseByEmail,
  createFranchise,
  createDefaultLists,
  getListsByFranchiseId,
  getLeadsByFranchiseId,
  getLeadsByFranchiseIdAndAccess,
  createLead,
  updateLead,
  deleteLead,
  moveLeadToList,
  createList,
  updateList,
  deleteList,
  getObservationsByLeadId,
  createObservation,
  updateObservation,
  deleteObservation,
  getLeadById,
  createLeadHistory,
  getFranchiseAccessesByEmailAndCNPJ,
  getFranchiseAccessByEmailAndRole,
  createFranchiseAccess,
  countFranchiseAccessesByRole,
  getFranchiseByEmailAndCNPJ,
  createAuditLog,
  getAuditLogsByFranchise,
  getAccessesByFranchise,
  updateAccessPassword,
  deleteAccess,
  getAccessById,
  getAuditLogsByPeriod,
  updateAccessInfo,
  getPerformanceMetrics,
  getOrCreateVendorGoal,
  updateVendorGoal,
  getVendorGoalsByFranchise,
  getVendorGoal,
  getVendorRanking,
  getVendorRankingByPeriod,
  getAllVendorsRanking,
  getAllVendorsRankingByDateRange,
  getDailyConversionEvolution,
} from "./db";
import { TRPCError } from "@trpc/server";
import { isValidCNPJ } from "../shared/validators";
import { gte } from "drizzle-orm";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(FRANCHISE_COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  franchise: router({
    register: publicProcedure
      .input(
        z.object({
          name: z.string().min(1, "Nome é obrigatório"),
          cnpj: z.string().min(1, "CNPJ é obrigatório"),
          phone: z.string().min(10, "Telefone inválido"),
          email: z.string().email("Email inválido"),
          password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
          role: z.enum(["admin", "vendedor"]).default("admin"),
          vendorName: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Validar CNPJ
        if (!isValidCNPJ(input.cnpj)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "CNPJ inválido" });
        }
        
        // Verificar se CNPJ já existe
        let franchise = await getFranchiseByEmailAndCNPJ(input.email, input.cnpj);
        
        // Se não existe, criar nova franquia
        if (!franchise || franchise === null) {
          const existing = await getFranchiseByEmail(input.email);
          if (existing) {
            throw new TRPCError({ code: "CONFLICT", message: "Email já registrado em outro CNPJ" });
          }
          const passwordHash = await bcrypt.hash(input.password, 10);
          franchise = await createFranchise({
            name: input.name,
            cnpj: input.cnpj,
            phone: input.phone,
            email: input.email,
            passwordHash,
          });
          if (!franchise) {
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao criar franquia" });
          }
          await createDefaultLists(franchise.id);
        }
        
        // Validar limite de acessos (4 máximo: 1 admin + 3 vendedor)
        const adminCount = await countFranchiseAccessesByRole(franchise.id, "admin");
        const vendedorCount = await countFranchiseAccessesByRole(franchise.id, "vendedor");
        
        if (input.role === "admin" && adminCount >= 1) {
          throw new TRPCError({ code: "CONFLICT", message: "Já existe um administrador para este CNPJ" });
        }
        if (input.role === "vendedor" && vendedorCount >= 3) {
          throw new TRPCError({ code: "CONFLICT", message: "Limite de 3 vendedores atingido para este CNPJ" });
        }
        
        // Nota: Não validamos duplicidade de email+role porque queremos permitir
        // múltiplos acessos vendedor com o mesmo email (1 ADM + 3 Vendedor)
        // A única restrição é a contagem total por papel (1 admin, 3 vendedor)
        
        // Criar novo acesso
        const access = await createFranchiseAccess({
          franchiseId: franchise.id,
          email: input.email,
          role: input.role,
          vendorName: input.role === "vendedor" ? input.vendorName : undefined,
        });
        
        if (!access) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao criar acesso" });
        }
        
        // Definir cookie de sessão com role e accessId
        await franchiseAuthService.setSessionCookie(
          ctx.res,
          franchise.id,
          input.email,
          ctx.req,
          input.role,
          access.id,
          input.role === "vendedor" ? input.vendorName : undefined,
          franchise.name
        );
        return { success: true, franchiseId: franchise.id, role: input.role, accessId: access.id, vendorName: access.vendorName };
      }),

    login: publicProcedure
      .input(
        z.object({
          email: z.string().email("Email inválido"),
          password: z.string(),
          cnpj: z.string().optional(),
          role: z.enum(["admin", "vendedor"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const franchise = await getFranchiseByEmail(input.email);
        if (!franchise) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou senha inválidos" });
        }
        const isValid = await bcrypt.compare(input.password, franchise.passwordHash);
        if (!isValid) {
          // Registrar tentativa de login falhada
          try {
            const accesses = await getFranchiseAccessesByEmailAndCNPJ(input.email, franchise.cnpj);
            if (accesses.length > 0) {
              // Auditoria de falha de login (temporariamente desabilitado)
              // await createAuditLog({
              //   accessId: accesses[0].id,
              //   franchiseId: franchise.id,
              //   email: input.email,
              //   role: accesses[0].role,
              //   action: "login",
              //   status: "failed",
              //   reason: "Senha inválida",
              //   ipAddress: ctx.req.headers["x-forwarded-for"]?.toString() || ctx.req.socket.remoteAddress || undefined,
              //   userAgent: ctx.req.headers["user-agent"]?.toString(),
              // });
            }
          } catch (e) {
            console.error("Erro ao registrar auditoria de falha", e);
          }
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou senha inválidos" });
        }
        
        // Se CNPJ e role foram fornecidos, usar acesso específico
        if (input.cnpj && input.role) {
          const access = await getFranchiseAccessByEmailAndRole(input.email, input.cnpj, input.role);
          if (!access) {
            throw new TRPCError({ code: "UNAUTHORIZED", message: "Acesso não encontrado" });
          }
          
          // Validar senha do acesso se existir, senão usar senha da franquia
          if (access.passwordHash) {
            const isValid = await bcrypt.compare(input.password, access.passwordHash);
            if (!isValid) {
              throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou senha inválidos" });
            }
          }
          
          await franchiseAuthService.setSessionCookie(
            ctx.res,
            franchise.id,
            input.email,
            ctx.req,
            input.role,
            access.id,
            access.vendorName || undefined,
            franchise.name
          );
          
          // Registrar auditoria de login bem-sucedido (temporariamente desabilitado)
          // await createAuditLog({
          //   accessId: access.id,
          //   franchiseId: franchise.id,
          //   email: input.email,
          //   role: input.role,
          //   action: "login",
          //   status: "success",
          //   reason: undefined,
          //   ipAddress: ctx.req.headers["x-forwarded-for"]?.toString() || ctx.req.socket.remoteAddress || undefined,
          //   userAgent: ctx.req.headers["user-agent"]?.toString(),
          // });
          
          return { success: true, franchiseId: franchise.id, role: input.role, accessId: access.id };
        }
        
        // Se não forneceu CNPJ/role, buscar acessos disponíveis
        const accesses = await getFranchiseAccessesByEmailAndCNPJ(input.email, franchise.cnpj);
        
        if (accesses.length === 0) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Nenhum acesso disponível" });
        }
        
        if (accesses.length === 1) {
          // Se só tem um acesso, usar automaticamente
          const access = accesses[0];
          
          await franchiseAuthService.setSessionCookie(
            ctx.res,
            franchise.id,
            input.email,
            ctx.req,
            access.role,
            access.id
          );
          
          // Registrar auditoria de login bem-sucedido (temporariamente desabilitado)
          // await createAuditLog({
          //   accessId: access.id,
          //   franchiseId: franchise.id,
          //   email: input.email,
          //   role: access.role,
          //   action: "login",
          //   status: "success",
          //   reason: undefined,
          //   ipAddress: ctx.req.headers["x-forwarded-for"]?.toString() || ctx.req.socket.remoteAddress || undefined,
          //   userAgent: ctx.req.headers["user-agent"]?.toString(),
          // });
          
          return { success: true, franchiseId: franchise.id, role: access.role, accessId: access.id };
        }
        
        // Se tem múltiplos acessos, retornar lista para o frontend escolher
        return { 
          success: false, 
          requiresAccessSelection: true, 
          accesses: accesses.map((a, index) => ({ 
            id: a.id, 
            role: a.role,
            label: a.role === "admin" ? "Administrador" : `Vendedor ${index + 1}`
          })),
          franchiseId: franchise.id,
          cnpj: franchise.cnpj
        };
      }),

    access: router({
      list: protectedProcedure
        .input(z.object({ franchiseId: z.number() }))
        .query(async ({ input, ctx }) => {
          // Validar que o franchiseId pertence ao usuário autenticado
          if (ctx.franchiseSession?.franchiseId !== input.franchiseId) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado" });
          }
          const accesses = await getAccessesByFranchise(input.franchiseId);
          return accesses.map(a => ({
            id: a.id,
            email: a.email,
            role: a.role,
            vendorName: a.vendorName,
            createdAt: a.createdAt,
            hasPassword: !!a.passwordHash
          }));
        }),

      updatePassword: protectedProcedure
        .input(z.object({ accessId: z.number(), newPassword: z.string().min(6) }))
        .mutation(async ({ input, ctx }) => {
          const access = await getAccessById(input.accessId);
          if (!access) {
            throw new TRPCError({ code: "NOT_FOUND", message: "Acesso nao encontrado" });
          }
          
          // Validar que o acesso pertence à franquia autenticada
          if (ctx.franchiseSession?.franchiseId !== access.franchiseId) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado" });
          }

          const passwordHash = await bcrypt.hash(input.newPassword, 10);
          const updated = await updateAccessPassword(input.accessId, passwordHash);
          
          if (!updated) {
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao atualizar senha" });
          }
          
          // Registrar auditoria de mudança de senha (temporariamente desabilitado)
          // await createAuditLog({
          //   accessId: input.accessId,
          //   franchiseId: access.franchiseId,
          //   email: access.email,
          //   role: access.role,
          //   action: "password_change",
          //   status: "success",
          //   reason: undefined,
          //   ipAddress: ctx.req.headers["x-forwarded-for"]?.toString() || ctx.req.socket.remoteAddress || undefined,
          //   userAgent: ctx.req.headers["user-agent"]?.toString(),
          // });

          return { success: true };
        }),

      delete: protectedProcedure
        .input(z.object({ accessId: z.number() }))
        .mutation(async ({ input, ctx }) => {
          const access = await getAccessById(input.accessId);
          if (!access) {
            throw new TRPCError({ code: "NOT_FOUND", message: "Acesso nao encontrado" });
          }
          
          // Validar que o acesso pertence à franquia autenticada
          if (ctx.franchiseSession?.franchiseId !== access.franchiseId) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado" });
          }
          
          // Proteger contra deletar o acesso atual
          if (ctx.franchiseSession?.accessId === input.accessId) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Nao pode deletar seu proprio acesso" });
          }
          
          // Proteger contra deletar o ultimo admin
          const adminCount = await countFranchiseAccessesByRole(access.franchiseId, "admin");
          if (access.role === "admin" && adminCount <= 1) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Nao pode deletar o unico administrador" });
          }

          const success = await deleteAccess(input.accessId);
          if (!success) {
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao deletar acesso" });
          }
          
          // Registrar auditoria de exclusão (temporariamente desabilitado)
          // await createAuditLog({
          //   accessId: input.accessId,
          //   franchiseId: access.franchiseId,
          //   email: access.email,
          //   role: access.role,
          //   action: "delete",
          //   status: "success",
          //   reason: undefined,
          //   ipAddress: ctx.req.headers["x-forwarded-for"]?.toString() || ctx.req.socket.remoteAddress || undefined,
          //   userAgent: ctx.req.headers["user-agent"]?.toString(),
          // });

          return { success: true };
        }),

      auditLog: protectedProcedure
        .input(z.object({ franchiseId: z.number() }))
        .query(async ({ input, ctx }) => {
          if (ctx.franchiseSession?.franchiseId !== input.franchiseId) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado" });
          }
          return await getAuditLogsByFranchise(input.franchiseId, 100);
        }),

      auditLogByPeriod: protectedProcedure
        .input(z.object({ franchiseId: z.number(), days: z.number().min(1).max(365) }))
        .query(async ({ input, ctx }) => {
          if (ctx.franchiseSession?.franchiseId !== input.franchiseId) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado" });
          }
          return await getAuditLogsByPeriod(input.franchiseId, input.days);
        }),
      update: protectedProcedure
        .input(z.object({ accessId: z.number(), email: z.string().optional(), vendorName: z.string().optional() }))
        .mutation(async ({ input, ctx }) => {
          const access = await getAccessById(input.accessId);
          if (!access) throw new TRPCError({ code: "NOT_FOUND", message: "Acesso nao encontrado" });
          if (access.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
          const updated = await updateAccessInfo(input.accessId, input.email, input.vendorName);
          return { success: true, access: updated };
        }),
    }),
  }),

  lists: router({
    getAll: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input }) => {
        return await getListsByFranchiseId(input.franchiseId);
      }),

    create: protectedProcedure
      .input(z.object({ franchiseId: z.number(), name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const lists = await getListsByFranchiseId(input.franchiseId);
        const order = Math.max(...lists.map(l => l.order), 0) + 1;
        return await createList(input.franchiseId, input.name, order);
      }),

    update: protectedProcedure
      .input(z.object({ listId: z.number(), name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        await updateList(input.listId, input.name);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ listId: z.number() }))
      .mutation(async ({ input }) => {
        await deleteList(input.listId);
        return { success: true };
      }),
  }),

  leads: router({
    getByFranchise: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input, ctx }) => {
        // Filtrar leads baseado no papel e acesso
        return await getLeadsByFranchiseIdAndAccess(
          input.franchiseId,
          ctx.franchiseSession?.accessId,
          ctx.franchiseSession?.role
        );
      }),

    create: protectedProcedure
      .input(
        z.object({
          franchiseId: z.number(),
          listId: z.number(),
          name: z.string().min(1),
          phone: z.string().optional(),
          email: z.string().optional(),
          childName: z.string().optional(),
          childAge: z.number().optional(),
          observation: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const lead = await createLead({
          franchiseId: input.franchiseId,
          listId: input.listId,
          name: input.name,
          phone: input.phone,
          email: input.email,
          childName: input.childName,
          childAge: input.childAge,
          createdByAccessId: ctx.franchiseSession?.accessId,
        });

        if (!lead) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao criar lead" });
        }

        // Criar observação se fornecida
        if (input.observation && input.observation.trim()) {
          await createObservation({
            leadId: lead.id,
            content: input.observation,
          });
        }

        // Registrar no histórico
        await createLeadHistory({
          leadId: lead.id,
          franchiseId: input.franchiseId,
          fromListId: null,
          toListId: input.listId,
          action: "created",
          changedFields: JSON.stringify({ name: input.name }),
        });

        // Notificar admin sobre novo lead
        const vendorName = ctx.franchiseSession?.vendorName || "Vendedor";
        console.log(`[Notification] ${vendorName} criou novo lead: ${input.name}`);

        return lead;
      }),

    update: protectedProcedure
      .input(
        z.object({
          leadId: z.number(),
          franchiseId: z.number(),
          name: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().optional(),
          childName: z.string().optional(),
          childAge: z.number().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const lead = await getLeadById(input.leadId);
        if (!lead) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Lead não encontrado" });
        }

        // Validar que o vendedor só pode editar seus próprios leads
        if (ctx.franchiseSession?.role === "vendedor" && lead.createdByAccessId !== ctx.franchiseSession?.accessId) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Você só pode editar seus próprios leads" });
        }

        const changedFields: Record<string, unknown> = {};
        if (input.name && input.name !== lead.name) changedFields.name = input.name;
        if (input.phone && input.phone !== lead.phone) changedFields.phone = input.phone;
        if (input.email && input.email !== lead.email) changedFields.email = input.email;
        if (input.childName && input.childName !== lead.childName) changedFields.childName = input.childName;
        if (input.childAge && input.childAge !== lead.childAge) changedFields.childAge = input.childAge;

        await updateLead(input.leadId, {
          name: input.name || lead.name,
          phone: input.phone || lead.phone,
          email: input.email || lead.email,
          childName: input.childName || lead.childName,
          childAge: input.childAge || lead.childAge,
        });

        // Registrar mudança no histórico
        if (Object.keys(changedFields).length > 0) {
          await createLeadHistory({
            leadId: input.leadId,
            franchiseId: input.franchiseId,
            fromListId: lead.listId,
            toListId: lead.listId,
            action: "updated",
            changedFields: JSON.stringify(changedFields),
          });
        }

        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ leadId: z.number(), franchiseId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const lead = await getLeadById(input.leadId);
        if (!lead) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Lead não encontrado" });
        }

        // Validar que o vendedor só pode deletar seus próprios leads
        if (ctx.franchiseSession?.role === "vendedor" && lead.createdByAccessId !== ctx.franchiseSession?.accessId) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Você só pode deletar seus próprios leads" });
        }

        await deleteLead(input.leadId);
        return { success: true };
      }),

    move: protectedProcedure
      .input(
        z.object({
          leadId: z.number(),
          fromListId: z.number(),
          toListId: z.number(),
          franchiseId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const lead = await getLeadById(input.leadId);
        if (!lead) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Lead não encontrado" });
        }

        // Validar que o vendedor só pode mover seus próprios leads
        if (ctx.franchiseSession?.role === "vendedor" && lead.createdByAccessId !== ctx.franchiseSession?.accessId) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Você só pode mover seus próprios leads" });
        }

        await moveLeadToList(input.leadId, input.toListId);

        // Registrar no historico
        await createLeadHistory({
          leadId: input.leadId,
          franchiseId: input.franchiseId,
          fromListId: input.fromListId,
          toListId: input.toListId,
          action: "moved",
          changedFields: JSON.stringify({ listId: input.toListId }),
        });

        // Notificar sobre movimento de lead
        const vendorName = ctx.franchiseSession?.vendorName || "Vendedor";
        const statusMap: Record<number, string> = { 1: "Aberto", 2: "Fechado", 3: "Convertido" };
        const newStatus = statusMap[input.toListId] || "Desconhecido";
        console.log(`[Notification] ${vendorName} moveu lead "${lead.name}" para: ${newStatus}`);

        return { success: true };
      }),
  }),

  observations: router({
    getByLead: protectedProcedure
      .input(z.object({ leadId: z.number() }))
      .query(async ({ input }) => {
        return await getObservationsByLeadId(input.leadId);
      }),

    create: protectedProcedure
      .input(z.object({ leadId: z.number(), content: z.string().min(1) }))
      .mutation(async ({ input }) => {
        return await createObservation(input);
      }),

    update: protectedProcedure
      .input(z.object({ observationId: z.number(), content: z.string().min(1) }))
      .mutation(async ({ input }) => {
        await updateObservation(input.observationId, input.content);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ observationId: z.number() }))
      .mutation(async ({ input }) => {
        await deleteObservation(input.observationId);
        return { success: true };
      }),
  }),

  access: router({
    list: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input }) => {
        // TODO: Implementar listagem de acessos
        return [];
      }),

    create: protectedProcedure
      .input(z.object({ franchiseId: z.number(), email: z.string(), role: z.enum(["admin", "vendedor"]) }))
      .mutation(async ({ input }) => {
        // TODO: Implementar criação de acesso
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ accessId: z.number() }))
      .mutation(async ({ input }) => {
        // TODO: Implementar exclusão de acesso
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({ accessId: z.number(), email: z.string().optional(), vendorName: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        const access = await getAccessById(input.accessId);
        if (!access) throw new TRPCError({ code: "NOT_FOUND", message: "Acesso nao encontrado" });
        if (access.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        
        const updated = await updateAccessInfo(input.accessId, input.email, input.vendorName);
        return { success: true, access: updated };
      }),
  }),

  performance: router({
    metrics: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getPerformanceMetrics(input.franchiseId);
      }),
  }),

  goals: router({
    getByFranchise: protectedProcedure
      .input(z.object({ franchiseId: z.number(), month: z.number(), year: z.number() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getVendorGoalsByFranchise(input.franchiseId, input.month, input.year);
      }),
    
    getOrCreate: protectedProcedure
      .input(z.object({ franchiseId: z.number(), accessId: z.number(), month: z.number(), year: z.number() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getOrCreateVendorGoal(input.franchiseId, input.accessId, input.month, input.year);
      }),
    
    update: protectedProcedure
      .input(z.object({ goalId: z.number(), targetLeads: z.number(), targetConversions: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.franchiseSession) throw new TRPCError({ code: "UNAUTHORIZED" });
        if (ctx.franchiseSession.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
        
        const success = await updateVendorGoal(input.goalId, input.targetLeads, input.targetConversions);
        return { success };
      }),
  }),

  ranking: router({
    getTop3: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getVendorRanking(input.franchiseId);
      }),
    
    getByPeriod: protectedProcedure
      .input(z.object({ franchiseId: z.number(), days: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getVendorRankingByPeriod(input.franchiseId, input.days);
      }),
    
    getAll: protectedProcedure
      .input(z.object({ franchiseId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getAllVendorsRanking(input.franchiseId);
      }),
    
    getAllByDateRange: protectedProcedure
      .input(z.object({ franchiseId: z.number(), startDate: z.date().optional(), endDate: z.date().optional() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getAllVendorsRankingByDateRange(input.franchiseId, input.startDate, input.endDate);
      }),
    
    getDailyEvolution: protectedProcedure
      .input(z.object({ franchiseId: z.number(), startDate: z.date().optional(), endDate: z.date().optional() }))
      .query(async ({ input, ctx }) => {
        if (input.franchiseId !== ctx.franchiseSession?.franchiseId) throw new TRPCError({ code: "FORBIDDEN" });
        return await getDailyConversionEvolution(input.franchiseId, input.startDate, input.endDate);
      }),
  }),
});

export type AppRouter = typeof appRouter;
