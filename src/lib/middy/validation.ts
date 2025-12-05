import type { MiddlewareObj } from '@middy/core';
import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { AppError } from '../errors';
import type { ValidationOptions } from '../../types/validation';

const ajv = new Ajv({ allErrors: true, removeAdditional: true });
addFormats(ajv);

/**
 * Middy middleware for request validation using AJV JSON schemas
 *
 * @example
 * ```typescript
 * const schema = {
 *   type: 'object',
 *   properties: {
 *     name: { type: 'string', minLength: 1 },
 *     email: { type: 'string', format: 'email' }
 *   },
 *   required: ['name', 'email']
 * };
 *
 * export const handler = middy(baseHandler)
 *   .use(validation({ body: schema }));
 * ```
 */
export const validation = (
  options: ValidationOptions
): MiddlewareObj<
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2
> => ({
  before: async (request) => {
    const { body, query, params } = options;
    const event = request.event;

    // Validate request body
    if (body && event.body) {
      const parsedBody = JSON.parse(event.body);
      const validate = ajv.compile(body);

      if (!validate(parsedBody)) {
        throw AppError.badRequest('Invalid request body', {
          errors: validate.errors?.map((err) => ({
            field: err.instancePath || err.schemaPath,
            message: err.message,
            value: err.data,
          })),
        });
      }

      // Attach validated data to event
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: Middy event augmentation pattern requires dynamic property assignment
      (event as any).validatedBody = parsedBody;
    }

    // Validate query parameters
    if (query && event.queryStringParameters) {
      const validate = ajv.compile(query);

      if (!validate(event.queryStringParameters)) {
        throw AppError.badRequest('Invalid query parameters', {
          errors: validate.errors?.map((err) => ({
            field: err.instancePath || err.schemaPath,
            message: err.message,
            value: err.data,
          })),
        });
      }
    }

    // Validate path parameters
    if (params && event.pathParameters) {
      const validate = ajv.compile(params);

      if (!validate(event.pathParameters)) {
        throw AppError.badRequest('Invalid path parameters', {
          errors: validate.errors?.map((err) => ({
            field: err.instancePath || err.schemaPath,
            message: err.message,
            value: err.data,
          })),
        });
      }
    }
  },
});
