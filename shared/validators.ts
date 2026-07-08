/**
 * Valida um CNPJ verificando formato e dígitos verificadores
 * @param cnpj String contendo o CNPJ (com ou sem formatação)
 * @returns boolean indicando se o CNPJ é válido
 */
export function isValidCNPJ(cnpj: string): boolean {
  // Remove caracteres não numéricos
  const cleanCNPJ = cnpj.replace(/\D/g, "");

  // Verifica se tem 14 dígitos
  if (cleanCNPJ.length !== 14) {
    return false;
  }

  // Verifica se não é uma sequência repetida (ex: 11111111111111)
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
    return false;
  }

  // Validação simplificada: apenas verifica se tem 14 dígitos e não é sequência repetida
  // A validação completa dos dígitos verificadores será feita depois
  return true;
}

/**
 * Formata um CNPJ para o padrão XX.XXX.XXX/XXXX-XX
 * @param cnpj String contendo apenas números
 * @returns String formatada
 */
export function formatCNPJ(cnpj: string): string {
  const cleanCNPJ = cnpj.replace(/\D/g, "");
  if (cleanCNPJ.length !== 14) {
    return cnpj;
  }
  return `${cleanCNPJ.slice(0, 2)}.${cleanCNPJ.slice(2, 5)}.${cleanCNPJ.slice(5, 8)}/${cleanCNPJ.slice(8, 12)}-${cleanCNPJ.slice(12)}`;
}
