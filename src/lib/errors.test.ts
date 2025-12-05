import { describe, it, expect } from 'vitest';
import { AppError, isAppError } from './errors';

describe('AppError', () => {
  it('creates badRequest error', () => {
    const err = AppError.badRequest('Bad', { foo: 'bar' });
    expect(err.status).toBe(400);
    expect(err.code).toBe('bad_request');
    expect(err.details).toEqual({ foo: 'bar' });
    expect(isAppError(err)).toBe(true);
  });

  it('creates unauthorized error', () => {
    const err = AppError.unauthorized('Nope');
    expect(err.status).toBe(401);
    expect(err.code).toBe('unauthorized');
  });

  it('creates forbidden error', () => {
    const err = AppError.forbidden();
    expect(err.status).toBe(403);
    expect(err.code).toBe('forbidden');
  });

  it('creates notFound error', () => {
    const err = AppError.notFound();
    expect(err.status).toBe(404);
    expect(err.code).toBe('not_found');
  });

  it('creates conflict error', () => {
    const err = AppError.conflict();
    expect(err.status).toBe(409);
    expect(err.code).toBe('conflict');
  });

  it('sets cause in constructor', () => {
    const cause = new Error('Root cause');
    const err = new AppError(500, 'Error with cause', { cause });
    expect((err as any).cause).toBe(cause);
  });

  it('isAppError returns false for non-AppError', () => {
    expect(isAppError({})).toBe(false);
    expect(isAppError(null)).toBe(false);
    expect(isAppError(undefined)).toBe(false);
  });
});
