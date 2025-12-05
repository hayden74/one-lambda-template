import { describe, it, expect } from 'vitest';
import {
  generateTemporaryPassword,
  normalizeEmail,
  normalizeName,
} from './utils';

describe('utils', () => {
  describe('generateTemporaryPassword', () => {
    it('generates password with correct format', () => {
      const password = generateTemporaryPassword();
      expect(password).toMatch(/^Cogira@\d{4}$/);
    });

    it('generates password with 4-digit number', () => {
      const password = generateTemporaryPassword();
      const number = parseInt(password.split('@')[1]);
      expect(number).toBeGreaterThanOrEqual(1000);
      expect(number).toBeLessThan(10000);
    });

    it('generates different passwords', () => {
      const passwords = new Set();
      for (let i = 0; i < 10; i++) {
        passwords.add(generateTemporaryPassword());
      }
      expect(passwords.size).toBeGreaterThan(1);
    });
  });

  describe('normalizeEmail', () => {
    it('converts to lowercase', () => {
      expect(normalizeEmail('TEST@COGNIZANT.COM')).toBe('test@cognizant.com');
      expect(normalizeEmail('Test@Cognizant.Com')).toBe('test@cognizant.com');
    });

    it('trims whitespace', () => {
      expect(normalizeEmail('  test@cognizant.com  ')).toBe(
        'test@cognizant.com'
      );
      expect(normalizeEmail('\ttest@cognizant.com\n')).toBe(
        'test@cognizant.com'
      );
    });

    it('handles already normalized emails', () => {
      expect(normalizeEmail('test@cognizant.com')).toBe('test@cognizant.com');
    });
  });

  describe('normalizeName', () => {
    it('trims whitespace', () => {
      expect(normalizeName('  John Doe  ')).toBe('John Doe');
      expect(normalizeName('\tJohn\n')).toBe('John');
    });

    it('preserves case', () => {
      expect(normalizeName('John Doe')).toBe('John Doe');
      expect(normalizeName('JOHN DOE')).toBe('JOHN DOE');
    });

    it('handles already normalized names', () => {
      expect(normalizeName('John Doe')).toBe('John Doe');
    });
  });
});
