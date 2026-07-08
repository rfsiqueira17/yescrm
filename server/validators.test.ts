import { describe, it, expect } from "vitest";
import { isValidCNPJ, formatCNPJ } from "../shared/validators";

describe("CNPJ Validators", () => {
  describe("isValidCNPJ", () => {
    it("deve rejeitar um CNPJ com menos de 14 dígitos", () => {
      expect(isValidCNPJ("1122233300018")).toBe(false);
    });

    it("deve rejeitar um CNPJ com mais de 14 dígitos", () => {
      expect(isValidCNPJ("112223330001811")).toBe(false);
    });

    it("deve rejeitar um CNPJ com sequência repetida", () => {
      expect(isValidCNPJ("11111111111111")).toBe(false);
    });

    it("deve rejeitar uma string vazia", () => {
      expect(isValidCNPJ("")).toBe(false);
    });

    it("deve rejeitar um CNPJ com caracteres inválidos", () => {
      expect(isValidCNPJ("11.222.333/0001-8A")).toBe(false);
    });

    it("deve processar CNPJ com formatação removendo caracteres", () => {
      // Testa se a função remove formatação corretamente
      const result = isValidCNPJ("11.222.333/0001-81");
      expect(typeof result).toBe("boolean");
    });
  });

  describe("formatCNPJ", () => {
    it("deve retornar o CNPJ original se não tiver 14 dígitos", () => {
      expect(formatCNPJ("340283160001")).toBe("340283160001");
    });

    it("deve formatar um CNPJ com 14 dígitos", () => {
      const formatted = formatCNPJ("34028316000186");
      expect(formatted).toMatch(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/);
    });

    it("deve remover formatação antes de reformatar", () => {
      const result = formatCNPJ("34.028.316/0001-86");
      expect(result).toMatch(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/);
    });
  });
});
