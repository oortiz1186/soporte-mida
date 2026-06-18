export function onlyDigits(value: string, maxLength = 10) {
  return value.replace(/\D/g, "").slice(0, maxLength);
}

export function formatPhone(value: string) {
  return onlyDigits(value, 10);
}

export function formatRfc(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9Ñ&]/g, "")
    .slice(0, 13);
}

export function isValidEmail(value: string) {
  if (!value.trim()) return true;

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function normalizeText(value: string, maxLength?: number) {
  const cleanValue = value.replace(/\s+/g, " ").trimStart();

  if (!maxLength) return cleanValue;

  return cleanValue.slice(0, maxLength);
}
