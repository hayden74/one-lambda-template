/**
 * Quick verification script to display OpenAPI endpoints
 * Run with: ts-node verify-openapi.ts
 */

import { openApiDocument } from './openapi.js';

console.log('\n=== OpenAPI Document Verification ===\n');

console.log('📚 API Info:');
console.log(`  Title: ${openApiDocument.info.title}`);
console.log(`  Version: ${openApiDocument.info.version}`);
console.log(`  Description: ${openApiDocument.info.description}\n`);

console.log('🔒 Security Schemes:');
const securitySchemes = openApiDocument.components.securitySchemes;
if (securitySchemes) {
  Object.keys(securitySchemes).forEach((name) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: OpenAPI security scheme structure is dynamic and lacks proper typing
    const scheme = (securitySchemes as any)[name];
    console.log(`  - ${name}: ${scheme.type} (${scheme.scheme})`);
  });
}

console.log('\n🛣️  Documented Endpoints:');
const paths = openApiDocument.paths;
if (paths && typeof paths === 'object') {
  Object.entries(paths).forEach(([path, methods]) => {
    console.log(`\n  ${path}`);
    if (methods && typeof methods === 'object') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: OpenAPI operation object structure is dynamic and lacks proper typing
      Object.entries(methods).forEach(([method, details]: [string, any]) => {
        const tags = details.tags ? `[${details.tags.join(', ')}]` : '';
        const summary = details.summary || 'No summary';
        const security = details.security ? '🔒' : '🌐';
        console.log(
          `    ${security} ${method.toUpperCase()}: ${summary} ${tags}`
        );
      });
    }
  });
}

console.log('\n📦 Schemas:');
const schemas = openApiDocument.components.schemas;
if (schemas && typeof schemas === 'object') {
  Object.keys(schemas).forEach((schemaName) => {
    console.log(`  - ${schemaName}`);
  });
}

console.log(
  '\n✅ OpenAPI document successfully merged from feature fragments!\n'
);
