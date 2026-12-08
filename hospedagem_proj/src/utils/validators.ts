export const onlyDigits = (value: string | number | null = ''): string =>
  String(value ?? '').replace(/\D/g, '');

export function isValidEmail(email = ''): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidCep(cep = ''): boolean {
  return onlyDigits(cep).length === 8;
}

// Algoritmo de Luhn: valida se o número do cartão é bem formado
export function isValidCardNumber(number = ''): boolean {
  const digits = onlyDigits(number);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

// Validade "MM/AA" que ainda não venceu
export function isValidExpiry(value = ''): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const lastDayOfMonth = new Date(year, month, 0, 23, 59, 59);
  return lastDayOfMonth >= new Date();
}

export function isValidCvv(value = ''): boolean {
  return /^\d{3,4}$/.test(value);
}

export function parseDecimal(value: string): number {
  return Number(value.replace(',', '.'));
}

export function isPositiveNumber(value: string): boolean {
  const n = parseDecimal(value);
  return Number.isFinite(n) && n > 0;
}
