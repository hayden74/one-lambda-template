import { authOpenApiFragment } from '../features/auth/auth.openapi';
import { usersOpenApiFragment } from '../features/users/users.openapi';

type DocFragment = {
  paths?: Record<string, unknown>;
  components?: {
    schemas?: Record<string, unknown>;
  };
};

export const mergeDocs = (fragments: DocFragment[]) => {
  const paths = fragments.reduce<Record<string, unknown>>(
    (acc, fragment) => ({ ...acc, ...(fragment.paths ?? {}) }),
    {}
  );

  const schemas = fragments.reduce<Record<string, unknown>>(
    (acc, fragment) => ({
      ...acc,
      ...(fragment.components?.schemas ?? {}),
    }),
    {}
  );

  return { paths, schemas };
};

const merged = mergeDocs([authOpenApiFragment, usersOpenApiFragment]);

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Cogira API',
    version: '1.0.0',
    description:
      'REST API for Cogira application. Provides authentication and user management endpoints.',
    contact: {
      name: 'API Support',
      email: 'api@cogira.com',
    },
    license: {
      name: 'MIT',
    },
  },
  servers: [
    {
      url: 'https://api.cogira.com',
      description: 'Production server',
    },
    {
      url: 'https://staging-api.cogira.com',
      description: 'Staging server',
    },
    {
      url: 'http://localhost:3000',
      description: 'Local development server',
    },
  ],
  paths: merged.paths,
  components: {
    schemas: merged.schemas,
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'JWT token obtained from AWS Cognito authentication. Include in Authorization header as: Bearer <token>',
      },
    },
  },
  tags: [
    {
      name: 'Authentication',
      description: 'User authentication and account management endpoints',
    },
    {
      name: 'Users',
      description: 'User profile and user resource management endpoints',
    },
  ],
};
