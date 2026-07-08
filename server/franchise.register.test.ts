import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";

describe("Franchise Registration", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const ctx = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
      } as any,
      res: {} as any,
    };
    caller = appRouter.createCaller(ctx);
  });

  it("deve rejeitar registro com CNPJ inválido", async () => {
    try {
      await caller.franchise.register({
        name: "YES! Botafogo",
        cnpj: "12345678901234", // CNPJ inválido
        phone: "(21) 99999-9999",
        email: "botafogo@yes.com.br",
        password: "senha123",
      });
      expect.fail("Deveria ter lançado erro");
    } catch (error: any) {
      expect(error.message).toContain("CNPJ");
    }
  });

  it("deve rejeitar registro com email inválido", async () => {
    try {
      await caller.franchise.register({
        name: "YES! Botafogo",
        cnpj: "34028316000186",
        phone: "(21) 99999-9999",
        email: "email-invalido",
        password: "senha123",
      });
      expect.fail("Deveria ter lançado erro");
    } catch (error: any) {
      expect(error.message).toContain("Email");
    }
  });

  it("deve rejeitar registro com senha muito curta", async () => {
    try {
      await caller.franchise.register({
        name: "YES! Botafogo",
        cnpj: "34028316000186",
        phone: "(21) 99999-9999",
        email: "botafogo@yes.com.br",
        password: "123", // Senha muito curta
      });
      expect.fail("Deveria ter lançado erro");
    } catch (error: any) {
      expect(error.message).toContain("Senha");
    }
  });

  it("deve rejeitar registro com telefone inválido", async () => {
    try {
      await caller.franchise.register({
        name: "YES! Botafogo",
        cnpj: "34028316000186",
        phone: "123", // Telefone muito curto
        email: "botafogo@yes.com.br",
        password: "senha123",
      });
      expect.fail("Deveria ter lançado erro");
    } catch (error: any) {
      expect(error.message).toContain("Telefone");
    }
  });
});
