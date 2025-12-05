/**
 * Generate temporary password in format Cogira@XXXX
 * where XXXX is a random 4-digit number (1000-9999)
 */
export function generateTemporaryPassword(): string {
  const randomNumber = Math.floor(1000 + Math.random() * 9000);
  return `Cogira@${randomNumber}`;
}

/**
 * Normalize email to lowercase for consistent storage
 */
export function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

/**
 * Normalize name by trimming whitespace
 */
export function normalizeName(name: string): string {
  return name.trim();
}
