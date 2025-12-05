import type { JSONSchemaType } from 'ajv';

export interface ValidationOptions {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: JSON schema can validate any valid JSON structure
  body?: JSONSchemaType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: JSON schema can validate any valid JSON structure
  query?: JSONSchemaType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Reason: JSON schema can validate any valid JSON structure
  params?: JSONSchemaType<any>;
}

export const commonSchemas = {
  email: { type: 'string', format: 'email' } as const,
  uuid: { type: 'string', format: 'uuid' } as const,
  url: { type: 'string', format: 'uri' } as const,
  date: { type: 'string', format: 'date-time' } as const,
  positiveInteger: { type: 'integer', minimum: 1 } as const,
  nonEmptyString: { type: 'string', minLength: 1 } as const,
};
