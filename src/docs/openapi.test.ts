import { describe, it, expect } from 'vitest';

describe('OpenAPI document structure', () => {
  it('exposes a valid skeleton document', async () => {
    const mod = await import('./openapi');
    const doc = (mod as any).openApiDocument;
    expect(doc.openapi).toBe('3.0.3');
    expect(typeof doc.paths).toBe('object');
    expect(typeof doc.components.schemas).toBe('object');
  });

  it('mergeDocs merges fragments correctly', async () => {
    const mod = await import('./openapi');
    const mergeDocs = (mod as any).mergeDocs;
    const fragments = [
      { paths: { '/test': {} }, components: { schemas: { Test: {} } } },
      { paths: { '/other': {} }, components: { schemas: { Other: {} } } },
    ];
    const merged = mergeDocs(fragments);
    expect(merged.paths).toHaveProperty('/test');
    expect(merged.paths).toHaveProperty('/other');
    expect(merged.schemas).toHaveProperty('Test');
    expect(merged.schemas).toHaveProperty('Other');
  });

  it('openApiDocument contains correct info', async () => {
    const mod = await import('./openapi');
    const doc = (mod as any).openApiDocument;
    expect(doc.info.title).toBe('Cogira API');
    expect(doc.info.version).toBe('1.0.0');
    expect(doc.info.description).toContain('REST API for Cogira application');
    expect(doc.components.securitySchemes).toBeDefined();
    expect(doc.components.securitySchemes.bearerAuth).toBeDefined();
    expect(doc.servers).toBeDefined();
    expect(doc.servers.length).toBeGreaterThan(0);
    expect(doc.tags).toBeDefined();
  });
});
