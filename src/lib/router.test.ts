import { describe, it, expect } from 'vitest';
import { extractDomain, routeRequest } from './router';
import { AppRequest } from './request';

describe('router', () => {
  describe('extractDomain', () => {
    it('extracts domain from path', () => {
      expect(extractDomain('/auth/signup')).toBe('auth');
      expect(extractDomain('/docs')).toBe('docs');
      expect(extractDomain('/')).toBe('');
    });
  });

  describe('routeRequest', () => {
    it('routes to handler', async () => {
      const handler = async () => ({ statusCode: 200, body: 'ok' });
      const request = {
        path: '/test',
        method: 'GET',
        headers: { authorization: 'Bearer token' },
      } as AppRequest;

      const result = await routeRequest(request, { test: handler });
      expect(result.statusCode).toBe(200);
    });

    it('returns 404 for unknown domain', async () => {
      const request = {
        path: '/unknown',
        method: 'GET',
        headers: {},
      } as AppRequest;

      const result = await routeRequest(request, {});
      expect(result.statusCode).toBe(404);
    });

    it('returns 404 for OPTIONS', async () => {
      const request = {
        path: '/test',
        method: 'OPTIONS',
        headers: {},
      } as AppRequest;

      const result = await routeRequest(request, {});
      expect(result.statusCode).toBe(404);
    });

    it('allows public paths without auth', async () => {
      const handler = async () => ({ statusCode: 200, body: 'ok' });
      const request = {
        path: '/docs',
        method: 'GET',
        headers: {},
      } as AppRequest;

      const result = await routeRequest(request, { docs: handler });
      expect(result.statusCode).toBe(200);
    });

    it('routes to handler for non-public paths (auth enforced by middleware)', async () => {
      const handler = async () => ({ statusCode: 200, body: 'ok' });
      const request = {
        path: '/private',
        method: 'GET',
        headers: {},
      } as AppRequest;

      const result = await routeRequest(request, { private: handler });
      // Router delegates to handler; auth is enforced by middleware layer
      expect(result.statusCode).toBe(200);
    });

    it('accepts Bearer token', async () => {
      const handler = async () => ({ statusCode: 200, body: 'ok' });
      const request = {
        path: '/private',
        method: 'GET',
        headers: { authorization: 'Bearer token123' },
      } as AppRequest;

      const result = await routeRequest(request, { private: handler });
      expect(result.statusCode).toBe(200);
    });
  });
});
