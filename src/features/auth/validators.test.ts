import { describe, it, expect } from 'vitest';
import { validateEmail, validateName, validatePassword } from './validators';

describe('validators', () => {
  describe('validateEmail', () => {
    it('accepts valid cognizant email', () => {
      expect(validateEmail('test@cognizant.com')).toBe(true);
      expect(validateEmail('user.name@cognizant.com')).toBe(true);
      expect(validateEmail('TEST@COGNIZANT.COM')).toBe(true);
    });

    it('rejects non-cognizant emails', () => {
      expect(validateEmail('test@gmail.com')).toBe(false);
      expect(validateEmail('test@cognizant.co')).toBe(false);
    });

    it('rejects invalid formats', () => {
      expect(validateEmail('')).toBe(false);
      expect(validateEmail('notanemail')).toBe(false);
      expect(validateEmail('@cognizant.com')).toBe(false);
    });

    it('rejects non-string inputs', () => {
      expect(validateEmail(null as any)).toBe(false);
      expect(validateEmail(undefined as any)).toBe(false);
      expect(validateEmail(123 as any)).toBe(false);
    });
  });

  describe('validateName', () => {
    it('accepts valid names', () => {
      expect(validateName('John')).toBe(true);
      expect(validateName('John Doe')).toBe(true);
      expect(validateName('AB')).toBe(true);
    });

    it('rejects short names', () => {
      expect(validateName('A')).toBe(false);
      expect(validateName(' ')).toBe(false);
    });

    it('rejects invalid inputs', () => {
      expect(validateName('')).toBe(false);
      expect(validateName(null as any)).toBe(false);
      expect(validateName(undefined as any)).toBe(false);
      expect(validateName(123 as any)).toBe(false);
    });

    it('trims whitespace', () => {
      expect(validateName('  John  ')).toBe(true);
      expect(validateName('  A  ')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('accepts valid passwords', () => {
      expect(validatePassword('Test1234')).toBe(true);
      expect(validatePassword('Abcd1234')).toBe(true);
      expect(validatePassword('MyP@ssw0rd')).toBe(true);
    });

    it('rejects short passwords', () => {
      expect(validatePassword('Test123')).toBe(false);
      expect(validatePassword('Abc123')).toBe(false);
    });

    it('rejects passwords without uppercase', () => {
      expect(validatePassword('test1234')).toBe(false);
      expect(validatePassword('abcd1234')).toBe(false);
    });

    it('rejects passwords without lowercase', () => {
      expect(validatePassword('TEST1234')).toBe(false);
      expect(validatePassword('ABCD1234')).toBe(false);
    });

    it('rejects passwords without numbers', () => {
      expect(validatePassword('TestTest')).toBe(false);
      expect(validatePassword('AbcdEfgh')).toBe(false);
    });

    it('rejects invalid inputs', () => {
      expect(validatePassword('')).toBe(false);
      expect(validatePassword(null as any)).toBe(false);
      expect(validatePassword(undefined as any)).toBe(false);
      expect(validatePassword(123 as any)).toBe(false);
    });
  });
});
