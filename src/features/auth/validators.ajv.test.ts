/**
 * Auth Validators Tests (AJV-based)
 * Feature: feat-authentication-security-constitution-update
 *
 * Comprehensive test coverage for JSON Schema validation
 *
 * @module features/auth/validators.ajv.test
 */

import { describe, it, expect } from 'vitest';
import {
  validateSignupRequest,
  validateForgotPasswordRequest,
  validatePasswordResetRequest,
  validatePasswordResetConfirmation,
  formatValidationErrors,
  validateEmail,
  validateName,
  validatePassword,
} from './validators.ajv';

describe('validators.ajv', () => {
  describe('validateSignupRequest', () => {
    it('should accept valid signup request', () => {
      const validRequest = {
        email: 'test.user@cognizant.com',
        name: 'Test User',
      };
      const isValid = validateSignupRequest(validRequest);
      expect(isValid).toBe(true);
      expect(validateSignupRequest.errors).toBeNull();
    });

    it('should reject missing email', () => {
      const invalidRequest = {
        name: 'Test User',
      };
      const isValid = validateSignupRequest(invalidRequest);
      expect(isValid).toBe(false);
      expect(validateSignupRequest.errors).toBeDefined();
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors).toContain('email is required');
    });

    it('should reject missing name', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
      };
      const isValid = validateSignupRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors).toContain('name is required');
    });

    it('should reject non-cognizant email domain', () => {
      const invalidRequest = {
        email: 'test.user@gmail.com',
        name: 'Test User',
      };
      const isValid = validateSignupRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(validateSignupRequest.errors);
      // Check that error message indicates pattern validation failure
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should reject name shorter than 2 characters', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        name: 'A',
      };
      const isValid = validateSignupRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors.some((e) => e.includes('at least 2 characters'))).toBe(
        true
      );
    });

    it('should reject additional properties', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        name: 'Test User',
        extra: 'not allowed',
      };
      const isValid = validateSignupRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors.some((e) => e.includes('not allowed'))).toBe(true);
    });
  });

  describe('validateForgotPasswordRequest', () => {
    it('should accept valid forgot password request', () => {
      const validRequest = {
        email: 'test.user@cognizant.com',
      };
      const isValid = validateForgotPasswordRequest(validRequest);
      expect(isValid).toBe(true);
      expect(validateForgotPasswordRequest.errors).toBeNull();
    });

    it('should reject missing email', () => {
      const invalidRequest = {};
      const isValid = validateForgotPasswordRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validateForgotPasswordRequest.errors
      );
      expect(errors).toContain('email is required');
    });

    it('should reject non-cognizant email domain', () => {
      const invalidRequest = {
        email: 'test.user@outlook.com',
      };
      const isValid = validateForgotPasswordRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validateForgotPasswordRequest.errors
      );
      // Check that error message indicates pattern validation failure
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should reject additional properties', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        extra: 'not allowed',
      };
      const isValid = validateForgotPasswordRequest(invalidRequest);
      expect(isValid).toBe(false);
    });
  });

  describe('validatePasswordResetRequest', () => {
    it('should accept valid password reset request', () => {
      const validRequest = {
        email: 'test.user@cognizant.com',
        action: 'request',
      };
      const isValid = validatePasswordResetRequest(validRequest);
      expect(isValid).toBe(true);
      expect(validatePasswordResetRequest.errors).toBeNull();
    });

    it('should reject missing email', () => {
      const invalidRequest = {
        action: 'request',
      };
      const isValid = validatePasswordResetRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetRequest.errors
      );
      expect(errors).toContain('email is required');
    });

    it('should reject missing action', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
      };
      const isValid = validatePasswordResetRequest(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetRequest.errors
      );
      expect(errors).toContain('action is required');
    });

    it('should reject invalid action value', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'invalid',
      };
      const isValid = validatePasswordResetRequest(invalidRequest);
      expect(isValid).toBe(false);
    });

    it('should allow additional properties (for code field)', () => {
      const validRequest = {
        email: 'test.user@cognizant.com',
        action: 'request',
        code: '123456',
      };
      const isValid = validatePasswordResetRequest(validRequest);
      expect(isValid).toBe(true);
    });
  });

  describe('validatePasswordResetConfirmation', () => {
    it('should accept valid password reset confirmation', () => {
      const validRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
        newPassword: 'Password123',
        code: '123456',
      };
      const isValid = validatePasswordResetConfirmation(validRequest);
      expect(isValid).toBe(true);
      expect(validatePasswordResetConfirmation.errors).toBeNull();
    });

    it('should reject missing email', () => {
      const invalidRequest = {
        action: 'confirm',
        newPassword: 'Password123',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      expect(errors).toContain('email is required');
    });

    it('should reject missing action', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        newPassword: 'Password123',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      expect(errors).toContain('action is required');
    });

    it('should reject missing newPassword', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      expect(errors).toContain('newPassword is required');
    });

    it('should reject password shorter than 8 characters', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
        newPassword: 'Pass1',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      expect(errors.some((e) => e.includes('at least 8 characters'))).toBe(
        true
      );
    });

    it('should reject password without uppercase letter', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
        newPassword: 'password123',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      // Check that error message relates to password pattern validation
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should reject password without lowercase letter', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
        newPassword: 'PASSWORD123',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      // Check that error message relates to password pattern validation
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should reject password without number', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'confirm',
        newPassword: 'PasswordABC',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
      const errors = formatValidationErrors(
        validatePasswordResetConfirmation.errors
      );
      // Check that error message relates to password pattern validation
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should reject invalid action value', () => {
      const invalidRequest = {
        email: 'test.user@cognizant.com',
        action: 'request',
        newPassword: 'Password123',
      };
      const isValid = validatePasswordResetConfirmation(invalidRequest);
      expect(isValid).toBe(false);
    });
  });

  describe('formatValidationErrors', () => {
    it('should return default message for null errors', () => {
      const errors = formatValidationErrors(null);
      expect(errors).toEqual(['Validation failed']);
    });

    it('should return default message for undefined errors', () => {
      const errors = formatValidationErrors(undefined);
      expect(errors).toEqual(['Validation failed']);
    });

    it('should return default message for empty errors array', () => {
      const errors = formatValidationErrors([]);
      expect(errors).toEqual(['Validation failed']);
    });

    it('should format required field errors', () => {
      validateSignupRequest({});
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors).toContain('email is required');
      expect(errors).toContain('name is required');
    });

    it('should format pattern errors for email', () => {
      validateSignupRequest({
        email: 'invalid@gmail.com',
        name: 'Test',
      });
      const errors = formatValidationErrors(validateSignupRequest.errors);
      // Check that error message indicates pattern validation issue
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('pattern');
    });

    it('should format minLength errors', () => {
      validateSignupRequest({
        email: 'test@cognizant.com',
        name: 'A',
      });
      const errors = formatValidationErrors(validateSignupRequest.errors);
      expect(errors.some((e) => e.includes('at least 2 characters'))).toBe(
        true
      );
    });
  });

  describe('Legacy validators (deprecated)', () => {
    describe('validateEmail', () => {
      it('should accept valid cognizant email', () => {
        expect(validateEmail('test.user@cognizant.com')).toBe(true);
      });

      it('should reject non-cognizant email', () => {
        expect(validateEmail('test@gmail.com')).toBe(false);
      });

      it('should reject empty email', () => {
        expect(validateEmail('')).toBe(false);
      });

      it('should reject null email', () => {
        expect(validateEmail(null as any)).toBe(false);
      });

      it('should reject non-string email', () => {
        expect(validateEmail(123 as any)).toBe(false);
      });
    });

    describe('validateName', () => {
      it('should accept valid name', () => {
        expect(validateName('Test User')).toBe(true);
      });

      it('should reject name shorter than 2 characters', () => {
        expect(validateName('A')).toBe(false);
      });

      it('should reject empty name', () => {
        expect(validateName('')).toBe(false);
      });

      it('should reject whitespace-only name', () => {
        expect(validateName('  ')).toBe(false);
      });

      it('should reject null name', () => {
        expect(validateName(null as any)).toBe(false);
      });

      it('should reject non-string name', () => {
        expect(validateName(123 as any)).toBe(false);
      });
    });

    describe('validatePassword', () => {
      it('should accept valid password', () => {
        expect(validatePassword('Password123')).toBe(true);
      });

      it('should reject password shorter than 8 characters', () => {
        expect(validatePassword('Pass1')).toBe(false);
      });

      it('should reject password without uppercase letter', () => {
        expect(validatePassword('password123')).toBe(false);
      });

      it('should reject password without lowercase letter', () => {
        expect(validatePassword('PASSWORD123')).toBe(false);
      });

      it('should reject password without number', () => {
        expect(validatePassword('PasswordABC')).toBe(false);
      });

      it('should reject empty password', () => {
        expect(validatePassword('')).toBe(false);
      });

      it('should reject null password', () => {
        expect(validatePassword(null as any)).toBe(false);
      });

      it('should reject non-string password', () => {
        expect(validatePassword(123 as any)).toBe(false);
      });
    });
  });
});
