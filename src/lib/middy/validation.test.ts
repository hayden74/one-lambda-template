import { describe, it, expect } from 'vitest';
import { validation } from './validation';
import { AppError } from '../errors';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';

const createMockEvent = (
  overrides: Partial<APIGatewayProxyEventV2> = {}
): APIGatewayProxyEventV2 => ({
  version: '2.0',
  routeKey: 'POST /test',
  rawPath: '/test',
  rawQueryString: '',
  headers: {},
  requestContext: {} as any,
  isBase64Encoded: false,
  ...overrides,
});

const createMockRequest = (event: APIGatewayProxyEventV2) => ({
  event,
  context: {},
  response: undefined,
  error: undefined,
  internal: {},
});

describe('validation middleware', () => {
  it('should validate request body successfully', async () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1 },
        age: { type: 'number', minimum: 0 },
      },
      required: ['name'],
      additionalProperties: false,
    };

    const middleware = validation({ body: schema });
    const event = createMockEvent({
      body: JSON.stringify({ name: 'John', age: 30 }),
    });
    const request = createMockRequest(event);

    await middleware.before!(request);

    expect((event as any).validatedBody).toEqual({ name: 'John', age: 30 });
  });

  it('should throw error for invalid request body', async () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1 },
      },
      required: ['name'],
      additionalProperties: false,
    };

    const middleware = validation({ body: schema });
    const event = createMockEvent({
      body: JSON.stringify({ age: 30 }), // missing required 'name'
    });
    const request = createMockRequest(event);

    await expect(middleware.before!(request)).rejects.toThrow(AppError);
  });

  it('should validate query parameters successfully', async () => {
    const schema = {
      type: 'object',
      properties: {
        page: { type: 'string', pattern: '^[0-9]+$' },
        limit: { type: 'string', pattern: '^[0-9]+$' },
      },
      additionalProperties: false,
    };

    const middleware = validation({ query: schema });
    const event = createMockEvent({
      queryStringParameters: { page: '1', limit: '10' },
    });
    const request = createMockRequest(event);

    await expect(middleware.before!(request)).resolves.toBeUndefined();
  });

  it('should throw error for invalid query parameters', async () => {
    const schema = {
      type: 'object',
      properties: {
        page: { type: 'string', pattern: '^[0-9]+$' },
      },
      required: ['page'],
      additionalProperties: false,
    };

    const middleware = validation({ query: schema });
    const event = createMockEvent({
      queryStringParameters: { page: 'invalid' },
    });
    const request = createMockRequest(event);

    await expect(middleware.before!(request)).rejects.toThrow(AppError);
  });

  it('should validate path parameters successfully', async () => {
    const schema = {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
      },
      required: ['id'],
      additionalProperties: false,
    };

    const middleware = validation({ params: schema });
    const event = createMockEvent({
      pathParameters: { id: '123e4567-e89b-12d3-a456-426614174000' },
    });
    const request = createMockRequest(event);

    await expect(middleware.before!(request)).resolves.toBeUndefined();
  });

  it('should skip validation when no data provided', async () => {
    const schema = {
      type: 'object',
      properties: { name: { type: 'string' } },
      additionalProperties: false,
    };

    const middleware = validation({ body: schema });
    const event = createMockEvent(); // no body
    const request = createMockRequest(event);

    await expect(middleware.before!(request)).resolves.toBeUndefined();
  });
});
