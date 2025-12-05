/**
 * Auth Validators (AJV-based)
 * Feature: feat-authentication-security-constitution-update
 *
 * JSON Schema validation for authentication requests using AJV.
 * Replaces function-based validators with schema-based validation.
 *
 * @module features/auth/validators.ajv
 */

import Ajv, { type ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';

// Initialize AJV with formats support
const ajv = new Ajv({ allErrors: true, coerceTypes: false });
addFormats(ajv);

// ============================================================================
// SCHEMAS
// ============================================================================

/**
 * Signup Request Schema
 *
 * Validates:
 * - email: Required, must be from @cognizant.com domain
 * - name: Required, minimum 2 characters
 */
export const signupRequestSchema = {
  type: 'object',
  properties: {
    email: {
      type: 'string',
      pattern: '^[a-zA-Z0-9._%+-]+@cognizant\\.com$',
      description: 'Email must be from @cognizant.com domain',
    },
    name: {
      type: 'string',
      minLength: 2,
      description: 'Name must be at least 2 characters',
    },
  },
  required: ['email', 'name'],
  additionalProperties: false,
} as const;

/**
 * Forgot Password Request Schema
 *
 * Validates:
 * - email: Required, must be from @cognizant.com domain
 */
export const forgotPasswordRequestSchema = {
  type: 'object',
  properties: {
    email: {
      type: 'string',
      pattern: '^[a-zA-Z0-9._%+-]+@cognizant\\.com$',
      description: 'Email must be from @cognizant.com domain',
    },
  },
  required: ['email'],
  additionalProperties: false,
} as const;

/**
 * Password Reset Request Schema (request action)
 *
 * Validates:
 * - email: Required, from @cognizant.com
 * - action: Must be "request"
 */
export const passwordResetRequestSchema = {
  type: 'object',
  properties: {
    email: {
      type: 'string',
      pattern: '^[a-zA-Z0-9._%+-]+@cognizant\\.com$',
      description: 'Email must be from @cognizant.com domain',
    },
    action: {
      type: 'string',
      const: 'request',
      description: 'Action must be "request"',
    },
  },
  required: ['email', 'action'],
  additionalProperties: true,
} as const;

/**
 * Password Reset Confirmation Schema (confirm action)
 *
 * Validates:
 * - email: Required, from @cognizant.com
 * - action: Must be "confirm"
 * - newPassword: Required, min 8 chars, must have uppercase, lowercase, and number
 */
export const passwordResetConfirmationSchema = {
  type: 'object',
  properties: {
    email: {
      type: 'string',
      pattern: '^[a-zA-Z0-9._%+-]+@cognizant\\.com$',
      description: 'Email must be from @cognizant.com domain',
    },
    action: {
      type: 'string',
      const: 'confirm',
      description: 'Action must be "confirm"',
    },
    newPassword: {
      type: 'string',
      minLength: 8,
      pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$',
      description:
        'Password must be at least 8 characters with uppercase, lowercase, and number',
    },
  },
  required: ['email', 'action', 'newPassword'],
  additionalProperties: true,
} as const;

// ============================================================================
// COMPILED VALIDATORS
// ============================================================================

export const validateSignupRequest = ajv.compile(signupRequestSchema);
export const validateForgotPasswordRequest = ajv.compile(
  forgotPasswordRequestSchema
);
export const validatePasswordResetRequest = ajv.compile(
  passwordResetRequestSchema
);
export const validatePasswordResetConfirmation = ajv.compile(
  passwordResetConfirmationSchema
);

// ============================================================================
// ERROR FORMATTING
// ============================================================================

/**
 * Format AJV validation errors into user-friendly messages
 *
 * @param errors - Array of AJV ErrorObject
 * @returns Array of formatted error messages
 *
 * @example
 * ```typescript
 * const errors = formatValidationErrors(validateSignupRequest.errors);
 * // Returns: ["email must be from @cognizant.com domain", "name is required"]
 * ```
 */
export function formatValidationErrors(
  errors: ErrorObject[] | null | undefined
): string[] {
  if (!errors || errors.length === 0) {
    return ['Validation failed'];
  }

  return errors.map((error) => {
    const field =
      error.instancePath.replace(/^\//, '') ||
      error.params.missingProperty ||
      'field';

    switch (error.keyword) {
      case 'required':
        return `${error.params.missingProperty} is required`;
      case 'type':
        return `${field} must be a ${error.params.type}`;
      case 'minLength':
        return `${field} must be at least ${error.params.limit} characters`;
      case 'pattern':
        if (error.schema === '^[a-zA-Z0-9._%+-]+@cognizant\\.com$') {
          return `${field || 'email'} must be from @cognizant.com domain`;
        }
        if (error.schema === '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$') {
          return `${field} must contain uppercase, lowercase, and number`;
        }
        return error.message || `${field} format is invalid`;
      case 'additionalProperties':
        return `${error.params.additionalProperty} is not allowed`;
      default:
        return error.message || `${field} is invalid`;
    }
  });
}

// ============================================================================
// LEGACY FUNCTION VALIDATORS (For backward compatibility during migration)
// ============================================================================

/**
 * @deprecated Use validateSignupRequest with AJV schema instead
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@cognizant\.com$/i;
  return emailRegex.test(email);
}

/**
 * @deprecated Use validateSignupRequest with AJV schema instead
 */
export function validateName(name: string): boolean {
  if (!name || typeof name !== 'string') {
    return false;
  }
  return name.trim().length >= 2;
}

/**
 * @deprecated Use password pattern in AJV schemas instead
 */
export function validatePassword(password: string): boolean {
  if (!password || typeof password !== 'string') {
    return false;
  }
  if (password.length < 8) {
    return false;
  }
  if (!/[A-Z]/.test(password)) {
    return false;
  }
  if (!/[a-z]/.test(password)) {
    return false;
  }
  if (!/[0-9]/.test(password)) {
    return false;
  }
  return true;
}
