// ...existing code...
/**
 * Validate email format and domain
 * Must be from @cognizant.com domain
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@cognizant\.com$/i;
  return emailRegex.test(email);
}

/**
 * Validate name
 * Must be at least 2 characters
 */
export function validateName(name: string): boolean {
  if (!name || typeof name !== 'string') {
    return false;
  }

  return name.trim().length >= 2;
}

/**
 * Validate password strength
 * Cognito default: min 8 chars, uppercase, lowercase, numbers
 */
export function validatePassword(password: string): boolean {
  if (!password || typeof password !== 'string') {
    return false;
  }

  // Minimum 8 characters
  if (password.length < 8) {
    return false;
  }

  // Must contain uppercase
  if (!/[A-Z]/.test(password)) {
    return false;
  }

  // Must contain lowercase
  if (!/[a-z]/.test(password)) {
    return false;
  }

  // Must contain number
  if (!/[0-9]/.test(password)) {
    return false;
  }

  return true;
}
