import { describe, it, expect } from 'vitest';
import { handleDocs } from './docsController';

describe('docsController', () => {
  it('returns HTML documentation', async () => {
    const request = {
      path: '/docs',
      method: 'GET',
      correlationId: '123',
    } as any;

    const result = await handleDocs(request);

    expect(result.statusCode).toBe(200);
    expect(result.headers?.['Content-Type']).toBe('text/html');
    expect(result.body).toContain('<!DOCTYPE html>');
  });
});
