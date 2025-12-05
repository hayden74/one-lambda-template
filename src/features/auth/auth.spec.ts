import { describe, it, expect } from 'vitest';
import { validateEmail, validateName, validatePassword } from './validators';

describe('auth validators', () => {
  it('validateEmail works', () => {
    expect(validateEmail('test@cognizant.com')).toBe(true);
    expect(validateEmail('test@gmail.com')).toBe(false);
  });

  it('validateName works', () => {
    expect(validateName('John')).toBe(true);
    expect(validateName('A')).toBe(false);
  });

  it('validatePassword works', () => {
    expect(validatePassword('Test1234')).toBe(true);
    expect(validatePassword('weak')).toBe(false);
  });
});
