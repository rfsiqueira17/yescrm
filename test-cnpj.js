function isValidCNPJ(cnpj) {
  console.log("Input:", cnpj);
  
  // Remove caracteres não numéricos
  const cleanCNPJ = cnpj.replace(/\D/g, "");
  console.log("Clean:", cleanCNPJ);

  // Verifica se tem 14 dígitos
  if (cleanCNPJ.length !== 14) {
    console.log("Erro: comprimento inválido");
    return false;
  }

  // Verifica se não é uma sequência repetida
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
    console.log("Erro: sequência repetida");
    return false;
  }

  // Calcula o primeiro dígito verificador (posição 12)
  let sum = 0;
  let multiplier = 5;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cleanCNPJ[i]) * multiplier;
    multiplier = multiplier === 2 ? 9 : multiplier - 1;
  }
  let remainder = sum % 11;
  let firstDigit = remainder < 2 ? 0 : 11 - remainder;

  console.log(`Primeiro dígito: calculado=${firstDigit}, esperado=${cleanCNPJ[12]}`);

  if (firstDigit !== parseInt(cleanCNPJ[12])) {
    console.log("Erro: primeiro dígito não corresponde");
    return false;
  }

  // Calcula o segundo dígito verificador (posição 13)
  sum = 0;
  multiplier = 6;
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cleanCNPJ[i]) * multiplier;
    multiplier = multiplier === 2 ? 9 : multiplier - 1;
  }
  remainder = sum % 11;
  let secondDigit = remainder < 2 ? 0 : 11 - remainder;

  console.log(`Segundo dígito: calculado=${secondDigit}, esperado=${cleanCNPJ[13]}`);

  if (secondDigit !== parseInt(cleanCNPJ[13])) {
    console.log("Erro: segundo dígito não corresponde");
    return false;
  }

  console.log("✅ VÁLIDO");
  return true;
}

console.log("\n=== Testando 02608516000149 ===");
isValidCNPJ("02608516000149");

console.log("\n=== Testando 02.608.516/0001-49 ===");
isValidCNPJ("02.608.516/0001-49");
