import { describe, it, expect } from 'vitest';
import { handleAuth } from './auth/auth.controller';
import { handleDocs } from './docs/docsController';

describe('features index', () => {
  it('exports auth handler', () => {
    expect(handleAuth).toBeDefined();
    expect(typeof handleAuth).toBe('function');
  });

  it('exports docs handler', () => {
    expect(handleDocs).toBeDefined();
    expect(typeof handleDocs).toBe('function');
  });
});
