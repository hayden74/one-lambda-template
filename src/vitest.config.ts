import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.ts', '**/*.spec.ts'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    clearMocks: true,
    restoreMocks: true,
    reporters: ['default'],
    coverage: {
      enabled: true,
      provider: 'v8',
      reportsDirectory: '../coverage',
      reporter: ['text', 'html', 'lcov'],
      include: [
        '**/*.ts', // Include all TypeScript files
      ],
      exclude: [
        'node_modules/**',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/__tests__/**',
        '**/tests/**',
        '**/__mocks__/**',
        '**/*.d.ts',
        '**/types/**', // Exclude type definition files
        '**/*types.ts', // Exclude types.ts files (e.g., auth/types.ts, users/types.ts)
        '**/models/**', // Exclude models as requested
        '**/*Entity.ts', // Exclude DynamoDB Toolbox entity definitions
        '**/*.config.ts', // Exclude config files (vitest, eslint, etc.)
        '**/coverage/**',
        '**/dist/**',
        '**/docs/**', // Exclude OpenAPI documentation generation
      ],
      thresholds: {
        global: {
          statements: 90,
          branches: 80,
          functions: 90,
          lines: 90,
        },
      },
    },
  },
});
