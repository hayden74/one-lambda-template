import { describe, it, expect } from 'vitest';
import { buildResponse } from './http';

describe('http', () => {
  it('builds response with status and body', () => {
    const result = buildResponse(200, { message: 'success' });
    expect(result.statusCode).toBe(200);
    expect(result.body).toBe(JSON.stringify({ message: 'success' }));
  });

  it('builds response with different status codes', () => {
    expect(buildResponse(404, { error: 'not found' }).statusCode).toBe(404);
    expect(buildResponse(500, { error: 'server error' }).statusCode).toBe(500);
  });
});
