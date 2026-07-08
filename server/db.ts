import { eq, sql, and, gte, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, franchises, lists, leads, observations, leadHistory, franchiseAccesses, accessAuditLog, vendorGoals, Franchise, List, Lead, Observation, InsertLead, InsertList, InsertObservation, LeadHistory, InsertLeadHistory, AccessAuditLog, InsertAccessAuditLog, FranchiseAccess } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Franchise queries
export async function getFranchiseByEmail(email: string): Promise<Franchise | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(franchises).where(eq(franchises.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createFranchise(data: { name: string; cnpj: string; phone: string; email: string; passwordHash: string }): Promise<Franchise | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(franchises).values(data);
    return { ...data, id: result[0].insertId as number, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    console.error("[Database] Failed to create franchise:", error);
    return null;
  }
}

// List queries
export async function getListsByFranchiseId(franchiseId: number): Promise<List[]> {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(lists).where(eq(lists.franchiseId, franchiseId));
}

export async function createDefaultLists(franchiseId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const defaultLists = [
    { name: "Novos Leads", order: 1, isDefault: true },
    { name: "Sem Resposta", order: 2, isDefault: true },
    { name: "Sem Interesse", order: 3, isDefault: true },
    { name: "Em Negociação", order: 4, isDefault: true },
    { name: "Aguardando Pagamento", order: 5, isDefault: true },
    { name: "Matriculado", order: 6, isDefault: true },
  ];
  for (const list of defaultLists) {
    await db.insert(lists).values({ franchiseId, ...list });
  }
}

export async function createList(franchiseId: number, name: string, order: number): Promise<List | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(lists).values({ franchiseId, name, order, isDefault: false });
    return { id: result[0].insertId as number, franchiseId, name, order, isDefault: false, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    console.error("[Database] Failed to create list:", error);
    return null;
  }
}

export async function updateList(listId: number, name: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(lists).set({ name, updatedAt: new Date() }).where(eq(lists.id, listId));
}

export async function deleteList(listId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(lists).where(eq(lists.id, listId));
}

// Lead queries
export async function getLeadsByListId(listId: number): Promise<Lead[]> {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(leads).where(eq(leads.listId, listId));
}

export async function getLeadsByFranchiseId(franchiseId: number): Promise<Lead[]> {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(leads).where(eq(leads.franchiseId, franchiseId));
}

export async function createLead(data: InsertLead): Promise<Lead | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(leads).values(data);
    return { ...data, id: result[0].insertId as number, createdAt: new Date(), updatedAt: new Date() } as Lead;
  } catch (error) {
    console.error("[Database] Failed to create lead:", error);
    return null;
  }
}

export async function updateLead(leadId: number, data: Partial<Lead>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(leads).set({ ...data, updatedAt: new Date() }).where(eq(leads.id, leadId));
}

export async function deleteLead(leadId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(leads).where(eq(leads.id, leadId));
}

export async function moveLeadToList(leadId: number, listId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(leads).set({ listId, updatedAt: new Date() }).where(eq(leads.id, leadId));
}

// Observation queries
export async function getObservationsByLeadId(leadId: number): Promise<Observation[]> {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(observations).where(eq(observations.leadId, leadId));
}

export async function createObservation(data: InsertObservation): Promise<Observation | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(observations).values(data);
    return { ...data, id: result[0].insertId as number, createdAt: new Date(), updatedAt: new Date() } as Observation;
  } catch (error) {
    console.error("[Database] Failed to create observation:", error);
    return null;
  }
}

export async function updateObservation(observationId: number, content: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(observations).set({ content, updatedAt: new Date() }).where(eq(observations.id, observationId));
}

export async function deleteObservation(observationId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(observations).where(eq(observations.id, observationId));
}


// Lead History queries
export async function getLeadHistory(leadId: number): Promise<LeadHistory[]> {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(leadHistory).where(eq(leadHistory.leadId, leadId)).orderBy(leadHistory.createdAt);
}

export async function createLeadHistory(data: InsertLeadHistory): Promise<LeadHistory | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(leadHistory).values(data);
    return { ...data, id: result[0].insertId as number, createdAt: new Date() } as LeadHistory;
  } catch (error) {
    console.error("[Database] Failed to create lead history:", error);
    return null;
  }
}


export async function getLeadById(leadId: number): Promise<Lead | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  return result.length > 0 ? result[0] : null;
}


// Franchise Access queries
export async function getFranchiseAccesses(franchiseId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(franchiseAccesses).where(eq(franchiseAccesses.franchiseId, franchiseId));
}

export async function countFranchiseAccessesByRole(franchiseId: number, role: "admin" | "vendedor"): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: sql`COUNT(*)` }).from(franchiseAccesses).where(
    and(eq(franchiseAccesses.franchiseId, franchiseId), eq(franchiseAccesses.role, role))
  );
  return (result[0]?.count as number) || 0;
}

export async function createFranchiseAccess(data: { franchiseId: number; email: string; role: "admin" | "vendedor"; vendorName?: string }) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(franchiseAccesses).values(data);
    return { ...data, id: result[0].insertId as number, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    console.error("[Database] Failed to create franchise access:", error);
    return null;
  }
}

export async function deleteFranchiseAccess(accessId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(franchiseAccesses).where(eq(franchiseAccesses.id, accessId));
}

export async function getFranchiseAccessesByEmailAndCNPJ(email: string, cnpj: string) {
  const db = await getDb();
  if (!db) return [];
  const franchise = await db.select().from(franchises).where(eq(franchises.cnpj, cnpj)).limit(1);
  if (!franchise || franchise.length === 0) return [];
  
  return await db.select().from(franchiseAccesses).where(
    and(eq(franchiseAccesses.franchiseId, franchise[0].id), eq(franchiseAccesses.email, email))
  );
}

export async function getFranchiseAccessByEmailAndRole(email: string, cnpj: string, role: "admin" | "vendedor") {
  const db = await getDb();
  if (!db) return null;
  const franchise = await db.select().from(franchises).where(eq(franchises.cnpj, cnpj)).limit(1);
  if (!franchise || franchise.length === 0) return null;
  
  const result = await db.select().from(franchiseAccesses).where(
    and(
      eq(franchiseAccesses.franchiseId, franchise[0].id),
      eq(franchiseAccesses.email, email),
      eq(franchiseAccesses.role, role)
    )
  ).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getFranchiseByEmailAndCNPJ(email: string, cnpj: string): Promise<Franchise | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(franchises).where(eq(franchises.cnpj, cnpj)).limit(1);
  return result.length > 0 ? result[0] : null;
}


// Auditoria de Login
export async function createAuditLog(data: InsertAccessAuditLog): Promise<AccessAuditLog | null> {
  const db = await getDb();
  if (!db) return null;
  
  // Normalizar undefined para null para evitar problemas com bind parameters
  const normalized = {
    ...data,
    ipAddress: data.ipAddress ?? null,
    userAgent: data.userAgent ?? null,
    reason: data.reason ?? null,
  };
  
  await db.insert(accessAuditLog).values(normalized);
  
  const inserted = await db.select().from(accessAuditLog)
    .orderBy(sql`${accessAuditLog.id} DESC`)
    .limit(1);
  return inserted.length > 0 ? inserted[0] : null;
}

export async function getAuditLogsByAccess(accessId: number, limit: number = 50): Promise<AccessAuditLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(accessAuditLog)
    .where(eq(accessAuditLog.accessId, accessId))
    .orderBy(sql`${accessAuditLog.createdAt} DESC`)
    .limit(limit);
}

export async function getAuditLogsByFranchise(franchiseId: number, limit: number = 100): Promise<AccessAuditLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(accessAuditLog)
    .where(eq(accessAuditLog.franchiseId, franchiseId))
    .orderBy(sql`${accessAuditLog.createdAt} DESC`)
    .limit(limit);
}

// Gerenciamento de Acessos
export async function getAccessesByFranchise(franchiseId: number): Promise<FranchiseAccess[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(franchiseAccesses)
    .where(eq(franchiseAccesses.franchiseId, franchiseId))
    .orderBy(sql`${franchiseAccesses.role} ASC, ${franchiseAccesses.createdAt} ASC`);
}

export async function updateAccessPassword(accessId: number, passwordHash: string): Promise<FranchiseAccess | null> {
  const db = await getDb();
  if (!db) return null;
  
  await db.update(franchiseAccesses)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(franchiseAccesses.id, accessId));
  
  const result = await db.select().from(franchiseAccesses).where(eq(franchiseAccesses.id, accessId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function deleteAccess(accessId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  
  await db.delete(franchiseAccesses).where(eq(franchiseAccesses.id, accessId));
  return true;
}

export async function getAccessById(accessId: number): Promise<FranchiseAccess | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(franchiseAccesses).where(eq(franchiseAccesses.id, accessId)).limit(1);
  return result.length > 0 ? result[0] : null;
}


export async function getAuditLogsByPeriod(franchiseId: number, days: number): Promise<AccessAuditLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return await db.select().from(accessAuditLog)
    .where(and(
      eq(accessAuditLog.franchiseId, franchiseId),
      sql`${accessAuditLog.createdAt} >= ${startDate}`
    ))
    .orderBy(sql`${accessAuditLog.createdAt} DESC`);
}


export async function getLeadsByFranchiseIdAndAccess(
  franchiseId: number,
  accessId?: number,
  role?: string
): Promise<Lead[]> {
  const db = await getDb();
  if (!db) return [];

  // Admin vê todos os leads da franquia
  if (role === "admin") {
    return await db.select().from(leads).where(eq(leads.franchiseId, franchiseId));
  }

  // Vendedor vê apenas seus leads
  if (accessId) {
    return await db.select().from(leads).where(
      and(
        eq(leads.franchiseId, franchiseId),
        eq(leads.createdByAccessId, accessId)
      )
    );
  }

  return [];
}


// Editar email e nome do vendedor
export async function updateAccessInfo(accessId: number, email?: string, vendorName?: string): Promise<FranchiseAccess | null> {
  const db = await getDb();
  if (!db) return null;
  
  const updateData: Record<string, unknown> = {};
  if (email !== undefined) updateData.email = email;
  if (vendorName !== undefined) updateData.vendorName = vendorName;
  
  if (Object.keys(updateData).length === 0) return null;
  
  await db.update(franchiseAccesses).set(updateData).where(eq(franchiseAccesses.id, accessId));
  return await getAccessById(accessId);
}

// Contar leads por vendedor e status (baseado em lista)
export async function getLeadCountByAccessAndStatus(accessId: number): Promise<{ total: number; aberto: number; fechado: number; convertido: number }> {
  const db = await getDb();
  if (!db) return { total: 0, aberto: 0, fechado: 0, convertido: 0 };
  
  const allLeads = await db.select().from(leads).where(eq(leads.createdByAccessId, accessId));
  
  // Contar leads por lista (assumindo: lista 1=aberto, 2=fechado, 3=convertido)
  return {
    total: allLeads.length,
    aberto: allLeads.filter(l => l.listId === 1).length,
    fechado: allLeads.filter(l => l.listId === 2).length,
    convertido: allLeads.filter(l => l.listId === 3).length,
  };
}

// Obter métricas de desempenho por vendedor
export async function getPerformanceMetrics(franchiseId: number): Promise<Array<{
  accessId: number;
  vendorName: string;
  email: string;
  role: string;
  totalLeads: number;
  aberto: number;
  fechado: number;
  convertido: number;
}>> {
  const db = await getDb();
  if (!db) return [];
  
  const accesses = await db.select().from(franchiseAccesses).where(eq(franchiseAccesses.franchiseId, franchiseId));
  
  const metrics = await Promise.all(
    accesses.map(async (access) => {
      const counts = await getLeadCountByAccessAndStatus(access.id);
      return {
        accessId: access.id,
        vendorName: access.vendorName || "N/A",
        email: access.email,
        role: access.role,
        totalLeads: counts.total,
        aberto: counts.aberto,
        fechado: counts.fechado,
        convertido: counts.convertido,
      };
    })
  );
  
  return metrics;
}


// Tabela de notificações de atividade
export async function createActivityNotification(franchiseId: number, accessId: number, vendorName: string, action: string, leadName: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  // Aqui você pode salvar em banco ou usar um sistema de fila
  // Por enquanto, apenas logamos
  console.log(`[Notification] ${vendorName} ${action} lead "${leadName}" em franquia ${franchiseId}`);
}


// Metas de Vendedores
export async function getOrCreateVendorGoal(franchiseId: number, accessId: number, month: number, year: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const existing = await db.select().from(vendorGoals).where(
      and(
        eq(vendorGoals.franchiseId, franchiseId),
        eq(vendorGoals.accessId, accessId),
        eq(vendorGoals.month, month),
        eq(vendorGoals.year, year)
      )
    ).limit(1);

    if (existing.length > 0) return existing[0];

    // Criar meta padrão se não existir
    const result = await db.insert(vendorGoals).values({
      franchiseId,
      accessId,
      month,
      year,
      targetLeads: 20,
      targetConversions: 5,
    });

    return {
      id: result[0].insertId as number,
      franchiseId,
      accessId,
      month,
      year,
      targetLeads: 20,
      targetConversions: 5,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    console.error("[Database] Error getting/creating vendor goal:", error);
    return null;
  }
}

export async function updateVendorGoal(goalId: number, targetLeads: number, targetConversions: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.update(vendorGoals).set({
      targetLeads,
      targetConversions,
      updatedAt: new Date(),
    }).where(eq(vendorGoals.id, goalId));

    return true;
  } catch (error) {
    console.error("[Database] Error updating vendor goal:", error);
    return false;
  }
}

export async function getVendorGoalsByFranchise(franchiseId: number, month: number, year: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    const goals = await db.select().from(vendorGoals).where(
      and(
        eq(vendorGoals.franchiseId, franchiseId),
        eq(vendorGoals.month, month),
        eq(vendorGoals.year, year)
      )
    );

    return goals;
  } catch (error) {
    console.error("[Database] Error getting vendor goals:", error);
    return [];
  }
}

export async function getVendorGoal(franchiseId: number, accessId: number, month: number, year: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.select().from(vendorGoals).where(
      and(
        eq(vendorGoals.franchiseId, franchiseId),
        eq(vendorGoals.accessId, accessId),
        eq(vendorGoals.month, month),
        eq(vendorGoals.year, year)
      )
    ).limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Error getting vendor goal:", error);
    return null;
  }
}


// Ranking de Vendedores
// Calcular ranking com filtro de período (em dias)
export async function getVendorRankingByPeriod(franchiseId: number, days?: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Buscar todos os acessos vendedores
    const accesses = await db.select().from(franchiseAccesses).where(
      and(
        eq(franchiseAccesses.franchiseId, franchiseId),
        eq(franchiseAccesses.role, "vendedor")
      )
    );

    // Para cada vendedor, calcular métricas
    const ranking = await Promise.all(
      accesses.map(async (access) => {
        // Construir filtro de período se fornecido
        const filters: any[] = [
          eq(leads.franchiseId, franchiseId),
          eq(leads.createdByAccessId, access.id)
        ];
        
        if (days && days > 0) {
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - days);
          filters.push(sql`${leads.createdAt} >= ${startDate}`);
        }

        // Contar leads criados no período
        const leadsResult = await db.select().from(leads).where(and(...filters));
        const totalLeads = leadsResult.length;

        // Contar leads em negociação (listId 4 = "Em Negociação")
        const negotiationResult = await db.select().from(leads).where(
          and(
            ...filters,
            eq(leads.listId, 4) // "Em Negociação"
          )
        );
        const negotiation = negotiationResult.length;

        // Contar leads matriculados (listId 6 = "Matriculado")
        const enrollmentResult = await db.select().from(leads).where(
          and(
            ...filters,
            eq(leads.listId, 6) // "Matriculado"
          )
        );
        const enrollment = enrollmentResult.length;

        // Taxa de conversão = (negociação + matriculado) / total
        const totalConversions = negotiation + enrollment;
        const conversionRate = totalLeads > 0 ? ((totalConversions / totalLeads) * 100).toFixed(2) : "0.00";

        return {
          accessId: access.id,
          vendorName: access.vendorName || `Vendedor ${access.id}`,
          email: access.email,
          totalLeads,
          negotiation,
          enrollment,
          totalConversions,
          conversionRate: parseFloat(conversionRate as string),
        };
      })
    );

    // Ordenar por total de conversões (decrescente), depois por taxa de conversão
    ranking.sort((a, b) => {
      if (b.totalConversions !== a.totalConversions) {
        return b.totalConversions - a.totalConversions;
      }
      return b.conversionRate - a.conversionRate;
    });

    // Retornar top 3
    return ranking.slice(0, 3).map((vendor, index) => ({
      ...vendor,
      position: index + 1,
    }));
  } catch (error) {
    console.error("[Database] Error getting vendor ranking by period:", error);
    return [];
  }
}

// Ranking de TODOS os vendedores (sem limite top 3)
// Ranking com filtro de datas
export async function getAllVendorsRankingByDateRange(
  franchiseId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Buscar todos os acessos vendedores
    const accesses = await db.select().from(franchiseAccesses).where(
      and(
        eq(franchiseAccesses.franchiseId, franchiseId),
        eq(franchiseAccesses.role, "vendedor")
      )
    );

    // Para cada vendedor, calcular métricas
    const ranking = await Promise.all(
      accesses.map(async (access) => {
        // Construir condições de filtro de data
        const dateConditions = [];
        if (startDate) {
          dateConditions.push(gte(leads.createdAt, startDate));
        }
        if (endDate) {
          const nextDay = new Date(endDate);
          nextDay.setDate(nextDay.getDate() + 1);
          dateConditions.push(lt(leads.createdAt, nextDay));
        }

        const baseCondition = and(
          eq(leads.franchiseId, franchiseId),
          eq(leads.createdByAccessId, access.id),
          ...dateConditions
        );

        // Contar leads criados
        const leadsResult = await db.select().from(leads).where(baseCondition);
        const totalLeads = leadsResult.length;

        // Contar leads em negociação (listId 4 = "Em Negociação")
        const negotiationResult = await db.select().from(leads).where(
          and(baseCondition, eq(leads.listId, 4))
        );
        const negotiation = negotiationResult.length;

        // Contar leads matriculados (listId 6 = "Matriculado")
        const enrollmentResult = await db.select().from(leads).where(
          and(baseCondition, eq(leads.listId, 6))
        );
        const enrollment = enrollmentResult.length;

        // Taxa de conversão = (negociação + matriculado) / total
        const totalConversions = negotiation + enrollment;
        const conversionRate = totalLeads > 0 ? ((totalConversions / totalLeads) * 100).toFixed(2) : "0.00";

        return {
          accessId: access.id,
          vendorName: access.vendorName || `Vendedor ${access.id}`,
          email: access.email,
          totalLeads,
          negotiation,
          enrollment,
          totalConversions,
          conversionRate: parseFloat(conversionRate as string),
        };
      })
    );

    // Ordenar por taxa de conversão (decrescente), depois por total de conversões
    ranking.sort((a, b) => {
      if (b.conversionRate !== a.conversionRate) {
        return b.conversionRate - a.conversionRate;
      }
      return b.totalConversions - a.totalConversions;
    });

    // Retornar TODOS os vendedores com posição
    return ranking.map((vendor, index) => ({
      ...vendor,
      position: index + 1,
    }));
  } catch (error) {
    console.error("[Database] Error getting all vendors ranking by date range:", error);
    return [];
  }
}

// Dados de evolução diária de conversão por vendedor
export async function getDailyConversionEvolution(
  franchiseId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Buscar todos os leads no período
    const dateConditions = [];
    if (startDate) {
      dateConditions.push(gte(leads.createdAt, startDate));
    }
    if (endDate) {
      const nextDay = new Date(endDate);
      nextDay.setDate(nextDay.getDate() + 1);
      dateConditions.push(lt(leads.createdAt, nextDay));
    }

    const leadsData = await db.select().from(leads).where(
      and(
        eq(leads.franchiseId, franchiseId),
        ...dateConditions
      )
    );

    // Agrupar por data e calcular conversões
    const dailyData: { [date: string]: { leads: number; negotiations: number; enrollments: number } } = {};

    leadsData.forEach((lead) => {
      const date = new Date(lead.createdAt).toISOString().split('T')[0]; // YYYY-MM-DD
      if (!dailyData[date]) {
        dailyData[date] = { leads: 0, negotiations: 0, enrollments: 0 };
      }
      dailyData[date].leads += 1;

      if (lead.listId === 4) {
        dailyData[date].negotiations += 1;
      } else if (lead.listId === 6) {
        dailyData[date].enrollments += 1;
      }
    });

    // Converter para array e calcular taxa de conversão
    const result = Object.entries(dailyData)
      .map(([date, data]) => ({
        date,
        leads: data.leads,
        negotiations: data.negotiations,
        enrollments: data.enrollments,
        conversions: data.negotiations + data.enrollments,
        conversionRate: data.leads > 0 ? ((data.negotiations + data.enrollments) / data.leads) * 100 : 0,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return result;
  } catch (error) {
    console.error("[Database] Error getting daily conversion evolution:", error);
    return [];
  }
}

export async function getAllVendorsRanking(franchiseId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Buscar todos os acessos vendedores
    const accesses = await db.select().from(franchiseAccesses).where(
      and(
        eq(franchiseAccesses.franchiseId, franchiseId),
        eq(franchiseAccesses.role, "vendedor")
      )
    );

    // Para cada vendedor, calcular métricas
    const ranking = await Promise.all(
      accesses.map(async (access) => {
        // Contar leads criados
        const leadsResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id)
          )
        );
        const totalLeads = leadsResult.length;

        // Contar leads em negociação (listId 4 = "Em Negociação")
        const negotiationResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id),
            eq(leads.listId, 4) // "Em Negociação"
          )
        );
        const negotiation = negotiationResult.length;

        // Contar leads matriculados (listId 6 = "Matriculado")
        const enrollmentResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id),
            eq(leads.listId, 6) // "Matriculado"
          )
        );
        const enrollment = enrollmentResult.length;

        // Taxa de conversão = (negociação + matriculado) / total
        const totalConversions = negotiation + enrollment;
        const conversionRate = totalLeads > 0 ? ((totalConversions / totalLeads) * 100).toFixed(2) : "0.00";

        return {
          accessId: access.id,
          vendorName: access.vendorName || `Vendedor ${access.id}`,
          email: access.email,
          totalLeads,
          negotiation,
          enrollment,
          totalConversions,
          conversionRate: parseFloat(conversionRate as string),
        };
      })
    );

    // Ordenar por taxa de conversão (decrescente), depois por total de conversões
    ranking.sort((a, b) => {
      if (b.conversionRate !== a.conversionRate) {
        return b.conversionRate - a.conversionRate;
      }
      return b.totalConversions - a.totalConversions;
    });

    // Retornar TODOS os vendedores com posição
    return ranking.map((vendor, index) => ({
      ...vendor,
      position: index + 1,
    }));
  } catch (error) {
    console.error("[Database] Error getting all vendors ranking:", error);
    return [];
  }
}

export async function getVendorRanking(franchiseId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Buscar todos os acessos vendedores
    const accesses = await db.select().from(franchiseAccesses).where(
      and(
        eq(franchiseAccesses.franchiseId, franchiseId),
        eq(franchiseAccesses.role, "vendedor")
      )
    );

    // Para cada vendedor, calcular métricas
    const ranking = await Promise.all(
      accesses.map(async (access) => {
        // Contar leads criados
        const leadsResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id)
          )
        );
        const totalLeads = leadsResult.length;

        // Contar leads em negociação (listId 4 = "Em Negociação")
        const negotiationResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id),
            eq(leads.listId, 4) // "Em Negociação"
          )
        );
        const negotiation = negotiationResult.length;

        // Contar leads matriculados (listId 6 = "Matriculado")
        const enrollmentResult = await db.select().from(leads).where(
          and(
            eq(leads.franchiseId, franchiseId),
            eq(leads.createdByAccessId, access.id),
            eq(leads.listId, 6) // "Matriculado"
          )
        );
        const enrollment = enrollmentResult.length;

        // Taxa de conversão = (negociação + matriculado) / total
        const totalConversions = negotiation + enrollment;
        const conversionRate = totalLeads > 0 ? ((totalConversions / totalLeads) * 100).toFixed(2) : "0.00";

        return {
          accessId: access.id,
          vendorName: access.vendorName || `Vendedor ${access.id}`,
          email: access.email,
          totalLeads,
          negotiation,
          enrollment,
          totalConversions,
          conversionRate: parseFloat(conversionRate as string),
        };
      })
    );

    // Ordenar por total de conversões (decrescente), depois por taxa de conversão
    ranking.sort((a, b) => {
      if (b.totalConversions !== a.totalConversions) {
        return b.totalConversions - a.totalConversions;
      }
      return b.conversionRate - a.conversionRate;
    });

    // Retornar top 3
    return ranking.slice(0, 3).map((vendor, index) => ({
      ...vendor,
      position: index + 1,
    }));
  } catch (error) {
    console.error("[Database] Error getting vendor ranking:", error);
    return [];
  }
}
