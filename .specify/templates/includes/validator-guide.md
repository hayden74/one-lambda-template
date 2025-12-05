# Input Validation Guide

## Overview

Validators use AJV (Another JSON Schema Validator) to validate request bodies for POST/PUT/PATCH endpoints. This provides type-safe, schema-based validation with detailed error messages.

## When to Create validators.ts

### ✅ Required For:

- POST endpoints (create operations)
- PUT endpoints (full replace operations)
- PATCH endpoints (partial update operations)
- Any endpoint with request body

### ❌ Not Required For:

- GET endpoints (no request body)
- DELETE endpoints (no request body)
- Endpoints with path/query params only

## File Structure

```typescript
// features/users/validators.ts
import Ajv, { type ErrorObject, type JSONSchemaType } from 'ajv';

// Initialize AJV with settings
const ajv = new Ajv({
  allErrors: true, // Collect all errors, not just first
  strict: false, // Better error messages
});

// Security pattern: Disallow script tags to prevent XSS
const disallowScriptPattern = '^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$';

// Define request body type
export type CreateUserBody = {
  firstName: string;
  lastName: string;
  email: string;
};

// Define JSON schema with validation rules
const createUserSchema: JSONSchemaType<CreateUserBody> = {
  type: 'object',
  properties: {
    firstName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: disallowScriptPattern,
    },
    lastName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: disallowScriptPattern,
    },
    email: {
      type: 'string',
      format: 'email', // Built-in email validation
      maxLength: 255,
    },
  },
  required: ['firstName', 'lastName', 'email'],
  additionalProperties: false, // Reject unknown fields
};

// Compile validator (done once at module load)
export const validateCreateUser = ajv.compile(createUserSchema);

// Update schema (partial fields)
export type UpdateUserBody = Partial<CreateUserBody>;

const updateUserSchema: JSONSchemaType<UpdateUserBody> = {
  type: 'object',
  properties: {
    firstName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: disallowScriptPattern,
      nullable: true, // Optional for PATCH
    },
    lastName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: disallowScriptPattern,
      nullable: true,
    },
    email: {
      type: 'string',
      format: 'email',
      maxLength: 255,
      nullable: true,
    },
  },
  required: [], // All fields optional
  additionalProperties: false,
  minProperties: 1, // At least one field must be present
};

export const validateUpdateUser = ajv.compile(updateUserSchema);

// Format errors for API response
export const formatValidationErrors = (
  errors: ErrorObject[] | null | undefined
) =>
  (errors ?? []).map((error) => ({
    message: error.message ?? 'Invalid input',
    path: error.instancePath,
    keyword: error.keyword,
  }));
```

## Usage in Controllers

```typescript
// users.controller.ts
import {
  validateCreateUser,
  validateUpdateUser,
  formatValidationErrors,
  type CreateUserBody,
  type UpdateUserBody,
} from './validators';
import * as usersService from './users.service';
import { AppError } from '../../lib/errors';
import { buildResponse } from '../../lib/http';
import type { AppRequest } from '../../lib/request';

export async function createUserOp(req: AppRequest) {
  // Parse body as unknown first (no assumptions about type)
  const payload = (req.body ?? {}) as unknown;

  // Validate
  if (!validateCreateUser(payload)) {
    throw AppError.badRequest(
      'Invalid request body',
      formatValidationErrors(validateCreateUser.errors)
    );
  }

  // Now type-safe to use as CreateUserBody
  const data = payload as CreateUserBody;

  // Call service
  const user = await usersService.createUser(data);

  // Return success response
  return buildResponse(
    201,
    {
      domain: 'users',
      method: req.method,
      user,
    },
    {
      Location: `${req.basePath}/users/${user.id}`,
    }
  );
}

export async function updateUserOp(req: AppRequest) {
  const id = req.params?.id;
  if (!id) throw AppError.badRequest('Invalid id parameter');

  const payload = (req.body ?? {}) as unknown;

  // Validate
  if (!validateUpdateUser(payload)) {
    throw AppError.badRequest(
      'Invalid request body',
      formatValidationErrors(validateUpdateUser.errors)
    );
  }

  // Type-safe
  const data = payload as UpdateUserBody;

  // Call service
  const user = await usersService.updateUser(id, data);
  if (!user) throw AppError.notFound('User not found', { id });

  return buildResponse(200, {
    domain: 'users',
    method: req.method,
    user,
  });
}
```

## Validation Schema Patterns

### String Validation

```typescript
{
  type: 'string',
  minLength: 1,              // Not empty
  maxLength: 100,            // Prevent DoS attacks
  pattern: '^[a-zA-Z ]+$'    // Only letters and spaces
}

// With XSS prevention
{
  type: 'string',
  minLength: 1,
  maxLength: 100,
  pattern: '^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$'
}
```

### Email Validation

```typescript
{
  type: 'string',
  format: 'email',  // Built-in email validation
  maxLength: 255
}
```

### Number Validation

```typescript
// Integer
{
  type: 'number',
  minimum: 0,
  maximum: 100
}

// Float with precision
{
  type: 'number',
  minimum: 0,
  maximum: 100,
  multipleOf: 0.01  // Two decimal places
}
```

### Boolean Validation

```typescript
{
  type: 'boolean';
}
```

### Enum Validation

```typescript
{
  type: 'string',
  enum: ['active', 'inactive', 'pending']
}
```

### Date/Time Validation

```typescript
{
  type: 'string',
  format: 'date-time'  // ISO 8601 format
}

// Or custom pattern
{
  type: 'string',
  pattern: '^\\d{4}-\\d{2}-\\d{2}$'  // YYYY-MM-DD
}
```

### Array Validation

```typescript
{
  type: 'array',
  items: { type: 'string' },
  minItems: 1,
  maxItems: 10,
  uniqueItems: true
}

// Array of objects
{
  type: 'array',
  items: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      value: { type: 'number' }
    },
    required: ['name', 'value']
  }
}
```

### Nested Object Validation

```typescript
{
  type: 'object',
  properties: {
    address: {
      type: 'object',
      properties: {
        street: { type: 'string', maxLength: 200 },
        city: { type: 'string', maxLength: 100 },
        state: { type: 'string', pattern: '^[A-Z]{2}$' },
        zip: { type: 'string', pattern: '^[0-9]{5}$' }
      },
      required: ['street', 'city', 'state', 'zip'],
      additionalProperties: false
    }
  },
  required: ['address']
}
```

### Optional Fields (Nullable)

```typescript
// For PATCH/update operations
{
  type: 'object',
  properties: {
    name: {
      type: 'string',
      nullable: true,  // Field can be omitted
      minLength: 1,
      maxLength: 100
    }
  },
  required: [],
  minProperties: 1  // At least one field required
}
```

### Conditional Validation

```typescript
{
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['email', 'sms'] },
    email: { type: 'string', format: 'email' },
    phone: { type: 'string', pattern: '^\\+?[0-9]{10,15}$' }
  },
  required: ['type'],
  // If type=email, email is required
  // If type=sms, phone is required
  if: {
    properties: { type: { const: 'email' } }
  },
  then: {
    required: ['email']
  },
  else: {
    required: ['phone']
  }
}
```

## Security Considerations

### ✅ Always Include:

1. **additionalProperties: false**

   - Reject unexpected fields
   - Prevents injection of unintended data

2. **maxLength constraints**

   - Prevent DoS attacks via large payloads
   - Recommended: strings 100-1000 chars, arrays 10-100 items

3. **Pattern validation**

   - Prevent XSS: disallow `<script>` tags
   - Pattern: `^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$`

4. **strict: false in Ajv config**
   - Better error messages
   - More forgiving for optional properties

### ❌ Never Trust:

1. **Client-provided data without validation**
2. **Assumed field types** (always validate)
3. **Field existence** (use `required` array)
4. **Array/string lengths** (always set limits)

### Common Security Patterns

```typescript
// Prevent XSS in all string fields
const disallowScriptPattern = '^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$';

// Prevent SQL injection in search queries
const safeSearchPattern = '^[a-zA-Z0-9 ._-]+$';

// Safe email pattern (additional security)
const emailPattern = '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';

// Safe filename pattern
const filenamePattern = '^[a-zA-Z0-9_.-]+$';

// Safe URL pattern
const urlPattern =
  "^https?://[a-zA-Z0-9.-]+(?:/[a-zA-Z0-9._~:/?#\\[\\]@!$&'()*+,;=-]*)?$";
```

## Testing Validators

```typescript
// validators.test.ts
import { describe, it, expect } from 'vitest';
import {
  validateCreateUser,
  validateUpdateUser,
  formatValidationErrors,
  type CreateUserBody,
} from './validators';

describe('User Validators', () => {
  describe('validateCreateUser', () => {
    it('should accept valid user data', () => {
      const valid: CreateUserBody = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
      };

      expect(validateCreateUser(valid)).toBe(true);
      expect(validateCreateUser.errors).toBeNull();
    });

    it('should reject missing required fields', () => {
      const invalid = { firstName: 'John' }; // Missing lastName, email

      expect(validateCreateUser(invalid)).toBe(false);
      expect(validateCreateUser.errors).toHaveLength(2);
    });

    it('should reject empty strings', () => {
      const invalid = {
        firstName: '',
        lastName: 'Doe',
        email: 'john@example.com',
      };

      expect(validateCreateUser(invalid)).toBe(false);
      expect(validateCreateUser.errors?.[0].keyword).toBe('minLength');
    });

    it('should reject strings exceeding max length', () => {
      const invalid = {
        firstName: 'a'.repeat(101),
        lastName: 'Doe',
        email: 'john@example.com',
      };

      expect(validateCreateUser(invalid)).toBe(false);
      expect(validateCreateUser.errors?.[0].keyword).toBe('maxLength');
    });

    it('should reject invalid email format', () => {
      const invalid = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'not-an-email',
      };

      expect(validateCreateUser(invalid)).toBe(false);
      expect(validateCreateUser.errors?.[0].keyword).toBe('format');
    });

    it('should reject XSS attempts', () => {
      const xss = {
        firstName: '<script>alert("xss")</script>',
        lastName: 'Doe',
        email: 'john@example.com',
      };

      expect(validateCreateUser(xss)).toBe(false);
      expect(validateCreateUser.errors?.[0].keyword).toBe('pattern');
    });

    it('should reject additional properties', () => {
      const extra = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        admin: true, // Not in schema
      };

      expect(validateCreateUser(extra)).toBe(false);
      expect(validateCreateUser.errors?.[0].keyword).toBe(
        'additionalProperties'
      );
    });
  });

  describe('validateUpdateUser', () => {
    it('should accept partial updates', () => {
      const valid = { firstName: 'Jane' }; // Only one field

      expect(validateUpdateUser(valid)).toBe(true);
    });

    it('should reject empty updates', () => {
      const invalid = {}; // No fields

      expect(validateUpdateUser(invalid)).toBe(false);
      expect(validateUpdateUser.errors?.[0].keyword).toBe('minProperties');
    });

    it('should apply same validation rules as create', () => {
      const invalid = { firstName: '' }; // Empty string

      expect(validateUpdateUser(invalid)).toBe(false);
      expect(validateUpdateUser.errors?.[0].keyword).toBe('minLength');
    });
  });

  describe('formatValidationErrors', () => {
    it('should format AJV errors for API response', () => {
      const invalid = { firstName: 'John' }; // Missing required fields
      validateCreateUser(invalid);

      const formatted = formatValidationErrors(validateCreateUser.errors);

      expect(formatted).toEqual([
        {
          message: "must have required property 'lastName'",
          path: '',
          keyword: 'required',
        },
        {
          message: "must have required property 'email'",
          path: '',
          keyword: 'required',
        },
      ]);
    });

    it('should handle null errors', () => {
      const formatted = formatValidationErrors(null);
      expect(formatted).toEqual([]);
    });
  });
});
```

## Error Response Format

When validation fails, the error response looks like:

```json
{
  "error": {
    "code": "bad_request",
    "message": "Invalid request body",
    "details": [
      {
        "message": "must have required property 'email'",
        "path": "",
        "keyword": "required"
      },
      {
        "message": "must NOT have fewer than 1 characters",
        "path": "/firstName",
        "keyword": "minLength"
      }
    ]
  },
  "correlationId": "uuid-here"
}
```

## Advanced Patterns

### Reusable Schema Definitions

```typescript
// Common schema patterns
const commonSchemas = {
  nonEmptyString: {
    type: 'string' as const,
    minLength: 1,
    maxLength: 100,
    pattern: disallowScriptPattern,
  },
  email: {
    type: 'string' as const,
    format: 'email' as const,
    maxLength: 255,
  },
  url: {
    type: 'string' as const,
    format: 'uri' as const,
    maxLength: 2000,
  },
  phoneNumber: {
    type: 'string' as const,
    pattern: '^\\+?[0-9]{10,15}$',
  },
};

// Use in schemas
const createUserSchema: JSONSchemaType<CreateUserBody> = {
  type: 'object',
  properties: {
    firstName: commonSchemas.nonEmptyString,
    lastName: commonSchemas.nonEmptyString,
    email: commonSchemas.email,
  },
  required: ['firstName', 'lastName', 'email'],
  additionalProperties: false,
};
```

### Custom Keywords

```typescript
// Add custom validation keyword
ajv.addKeyword({
  keyword: 'isValidUsername',
  validate: (schema: boolean, data: string) => {
    if (!schema) return true;
    // Custom logic: alphanumeric + underscore, 3-20 chars
    return /^[a-zA-Z0-9_]{3,20}$/.test(data);
  },
  errors: false,
});

// Use in schema
const schema = {
  type: 'string',
  isValidUsername: true,
};
```

### Async Validation (DB Uniqueness)

```typescript
// For uniqueness checks (e.g., email already exists)
// Do this in controller, not validator
export async function createUserOp(req: AppRequest) {
  const payload = (req.body ?? {}) as unknown;

  // Schema validation first
  if (!validateCreateUser(payload)) {
    throw AppError.badRequest(
      'Invalid body',
      formatValidationErrors(validateCreateUser.errors)
    );
  }

  const data = payload as CreateUserBody;

  // Then check uniqueness
  const existing = await usersService.getUserByEmail(data.email);
  if (existing) {
    throw AppError.badRequest('Email already registered', { field: 'email' });
  }

  // Proceed with creation
  const user = await usersService.createUser(data);
  return buildResponse(201, { domain: 'users', method: req.method, user });
}
```

## Summary Checklist

Before completing validator implementation:

- [ ] validators.ts created for all write operations
- [ ] Request body types defined and exported
- [ ] AJV schemas match TypeScript types
- [ ] All fields have appropriate validation rules
- [ ] XSS prevention patterns applied
- [ ] maxLength limits set for all strings/arrays
- [ ] additionalProperties: false on all schemas
- [ ] formatValidationErrors helper exported
- [ ] Validators compiled at module load
- [ ] Comprehensive test coverage
- [ ] Controllers use validators correctly
