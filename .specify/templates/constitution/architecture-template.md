# Constitution Architecture Standards

<!--
Section: architecture
Priority: high
Applies to: all projects
Dependencies: [core]
Version: 1.0.0
Last Updated: [YYYY-MM-DD]
Project: [PROJECT_NAME]
-->

## 1. Architectural Principles

| Principle               | Description                        | Priority | Implementation          |
| ----------------------- | ---------------------------------- | -------- | ----------------------- |
| **Design Pattern**      | [ARCHITECTURE_PATTERN]             | MUST     | [PATTERN_EXAMPLE]       |
| Service Responsibility  | [SERVICE_RESPONSIBILITY_PRINCIPLE] | MUST     | One concern per service |
| State Management        | [STATE_MANAGEMENT_APPROACH]        | MUST     | Stateless/Event-driven  |
| Component Separation    | [COMPONENT_SEPARATION_PRINCIPLE]   | MUST     | Clear boundaries        |
| Data Access Pattern     | [DATA_ACCESS_PATTERN]              | MUST     | Repository/Gateway      |
| Performance Constraints | [PERFORMANCE_REQUIREMENTS]         | SHOULD   | Response time limits    |

---

## 2. Service Architecture

| Component        | Responsibility                 | Pattern               | Notes                                 |
| ---------------- | ------------------------------ | --------------------- | ------------------------------------- |
| **Handlers**     | Route requests to controllers  | Event parsing         | Thin wrapper, no logic                |
| **Controllers**  | HTTP request/response handling | Request orchestration | Call services, format responses       |
| **Services**     | Business logic execution       | Domain operations     | Pure business logic, no HTTP concerns |
| **Repositories** | Data access abstraction        | CRUD + queries        | Single data source per repo           |
| **Validators**   | Input validation (AJV schemas) | Schema compilation    | Required for write operations         |
| **Middleware**   | Cross-cutting concerns         | Middleware pipeline   | Auth, logging, errors                 |

### Service Layer Separation (MUST)

**File Organization:**

```
features/{domain}/
├── index.ts                    # Optional handler wrapper
├── {domain}.controller.ts      # Controller layer: HTTP request/response handling
├── {domain}.service.ts         # Service layer: Business logic (REQUIRED)
├── {domain}.repository.ts      # Data access (if domain-specific logic needed)
├── {domain}.openapi.ts         # OpenAPI 3.0 fragment (REQUIRED if adding/modifying endpoints)
├── validators.ts               # Input validation (REQUIRED for POST/PUT/PATCH)
└── {domain}.types.ts           # TypeScript types
```

**When to create OpenAPI fragment:**

- ✅ **REQUIRED**: New HTTP endpoints (GET, POST, PUT, PATCH, DELETE)
- ✅ **REQUIRED**: Modifying endpoint path, method, request/response schema
- ✅ **REQUIRED**: Adding/removing query parameters or path parameters
- ❌ **NOT REQUIRED**: Internal service refactoring without endpoint changes
- ❌ **NOT REQUIRED**: Repository changes that don't affect API contract
- ❌ **NOT REQUIRED**: Business logic updates that maintain same request/response

**Service Layer Responsibilities (MUST):**

- Transform repository entities to domain models
- Execute business logic independent of HTTP context
- Coordinate multiple repository calls
- Handle domain-specific validation
- Be testable without HTTP requests/responses

**Service Layer Prohibitions (WON'T):**

- Know about HTTP requests/responses
- Handle route parsing or middleware
- Access request/response objects directly
- Contain HTTP status codes or error responses

**OpenAPI Fragment Pattern (when endpoints change):**

```typescript
// features/users/users.openapi.ts
export const usersOpenApiFragment = {
  paths: {
    '/api/v1/users/{id}': {
      get: {
        summary: 'Get user by ID',
        tags: ['Users'],
        security: [{ bearerAuth: [] }], // If protected
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'User retrieved',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          401: { description: 'Unauthorized' },
          404: { description: 'User not found' },
        },
      },
    },
  },
  components: {
    schemas: {
      User: {
        type: 'object',
        required: ['id', 'email', 'name'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
        },
      },
    },
  },
};
```

**Remember**: Update `src/docs/openapi.ts` to import and merge the fragment.

**Example Service Layer:**

```typescript
// features/users/users.service.ts
import * as usersRepo from '../../data/usersRepo';
import type { User, NewUser } from './users.types';

/**
 * Transform DB entity to domain model
 * Removes internal fields (entityType) and sensitive data
 */
const toUser = (item: UserItem | null): User | null => {
  if (!item) return null;
  const { entityType, ...rest } = item;
  return rest as User;
};

/**
 * Get user by ID
 */
export async function getUserById(id: string): Promise<User | null> {
  const item = await usersRepo.getById(id);
  return toUser(item);
}

/**
 * Create new user
 */
export async function createUser(input: NewUser): Promise<User> {
  const now = dayjs().toISOString();
  const user: User = {
    id: uuidv4(),
    createdAt: now,
    modifiedAt: now,
    ...input,
  };
  await usersRepo.create({ ...user, entityType: USER_ENTITY_TYPE });
  return user;
}
```

### Error Handling Pattern (MUST)

**Use AppError for all error conditions:**

```typescript
// ✅ CORRECT: Throw AppError, let middleware handle response
if (!userId) {
  throw AppError.unauthorized('Missing user ID in JWT claims');
}

if (!user) {
  throw AppError.notFound('User not found', { userId });
}

if (user.status !== 'active') {
  throw AppError.forbidden('Account inactive', { status: user.status });
}

// ❌ INCORRECT: Manual buildResponse calls for errors
if (!userId) {
  return buildResponse(401, { error: 'Unauthorized' });
}
```

**AppError Methods:**

| Condition                | AppError Method           | HTTP Status | Example                                             |
| ------------------------ | ------------------------- | ----------- | --------------------------------------------------- |
| Invalid input            | `AppError.badRequest()`   | 400         | `throw AppError.badRequest('Invalid email format')` |
| Not authenticated        | `AppError.unauthorized()` | 401         | `throw AppError.unauthorized('Missing JWT token')`  |
| Insufficient permissions | `AppError.forbidden()`    | 403         | `throw AppError.forbidden('Account inactive')`      |
| Resource not found       | `AppError.notFound()`     | 404         | `throw AppError.notFound('User not found', { id })` |
| Server error             | Re-throw original         | 500         | Let global error handler catch                      |

**Benefits:**

- Consistent error response format via middleware
- Centralized error logging
- Cleaner controller code
- Easier to test

### Response Format Convention (SHOULD)

**Standard response structure:**

```typescript
// Success responses include domain context
return buildResponse(200, {
  domain: 'users',           // Feature domain
  method: request.method,    // HTTP method for logging
  [dataKey]: data            // Actual response data
});

// Examples by operation:
// GET /users/me
{ domain: 'users', method: 'GET', profile: {...} }

// GET /users
{ domain: 'users', method: 'GET', users: [...], nextToken: '...' }

// POST /users
{ domain: 'users', method: 'POST', user: {...} }

// PATCH /users/{id}
{ domain: 'users', method: 'PATCH', user: {...} }
```

### Input Validation Pattern (MUST for write operations)

**Create validators.ts for all POST/PUT/PATCH endpoints:**

```typescript
// features/users/validators.ts
import Ajv, { type ErrorObject, type JSONSchemaType } from 'ajv';

const ajv = new Ajv({ allErrors: true, strict: false });

export type CreateUserBody = {
  firstName: string;
  lastName: string;
};

const createUserSchema: JSONSchemaType<CreateUserBody> = {
  type: 'object',
  properties: {
    firstName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: '^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$', // Prevent XSS
    },
    lastName: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      pattern: '^(?!.*<script>)(?!.*</script>)[\\s\\S]{1,100}$',
    },
  },
  required: ['firstName', 'lastName'],
  additionalProperties: false, // Reject unknown fields
};

export const validateCreateUser = ajv.compile(createUserSchema);

export const formatValidationErrors = (
  errors: ErrorObject[] | null | undefined
) =>
  (errors ?? []).map((error) => ({
    message: error.message ?? 'Invalid input',
    path: error.instancePath,
  }));
```

**Usage in controller:**

```typescript
// features/users/users.controller.ts
import {
  validateCreateUser,
  formatValidationErrors,
  type CreateUserBody,
} from './validators';
import * as usersService from './users.service';

export async function createUserOp(req: AppRequest) {
  const payload = (req.body ?? {}) as unknown;

  // Validate
  if (!validateCreateUser(payload)) {
    throw AppError.badRequest(
      'Invalid body',
      formatValidationErrors(validateCreateUser.errors)
    );
  }

  // Type-safe after validation
  const data = payload as CreateUserBody;

  // Call service
  const user = await usersService.createUser(data);

  // Return formatted response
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
```

### Service Flow Pattern

| Step | Layer      | Action                         | Validation              |
| ---- | ---------- | ------------------------------ | ----------------------- |
| 1    | Controller | Parse request, validate input  | Schema validation (AJV) |
| 2    | Service    | Execute business logic         | Business rules          |
| 3    | Repository | Persist/retrieve data          | Data integrity          |
| 4    | Controller | Format response, handle errors | AppError pattern        |

### CRUD Operations Standard

| HTTP Method | Route Pattern   | Service Method      | Controller Pattern                                 |
| ----------- | --------------- | ------------------- | -------------------------------------------------- |
| POST        | `/resource`     | `create{Entity}()`  | Validate → Service → 201 + Location header         |
| GET         | `/resource/:id` | `get{Entity}ById()` | Validate ID → Service → 200 or 404                 |
| GET         | `/resource`     | `list{Entities}()`  | Parse query params → Service → 200 with pagination |
| PATCH       | `/resource/:id` | `update{Entity}()`  | Validate ID + body → Service → 200 or 404          |
| DELETE      | `/resource/:id` | `delete{Entity}()`  | Validate ID → Service → 204 or 404                 |

---

## 3. Database Design Standards

| Guideline             | Requirement                        | Priority    | When Required               |
| --------------------- | ---------------------------------- | ----------- | --------------------------- |
| **Primary Keys**      | [KEY_DEFINITION_REQUIREMENTS]      | MUST        | All tables                  |
| Partition Key Design  | [PARTITION_KEY_STRATEGY]           | MUST        | Avoid hot partitions        |
| Sort Key Design       | [SORT_KEY_STRATEGY]                | SHOULD      | When query patterns need it |
| **Secondary Indexes** | [SECONDARY_INDEX_CRITERIA]         | CONDITIONAL | Alternative query patterns  |
| Index Justification   | [INDEX_JUSTIFICATION_REQUIREMENTS] | MUST        | Before creating GSI/index   |
| **TTL Configuration** | [TTL_REQUIREMENTS]                 | MUST        | Transient data              |
| TTL Documentation     | [TTL_DOCUMENTATION_REQUIREMENTS]   | MUST        | When TTL is used            |
| **Capacity Mode**     | [CAPACITY_MODE_SELECTION]          | MUST        | All tables                  |
| On-Demand Mode        | Use for unpredictable traffic      | SHOULD      | Variable load patterns      |
| Provisioned Mode      | Use for predictable traffic        | SHOULD      | Consistent load patterns    |

### Database Prohibitions (WON'T)

- Create indexes without justification
- Use TTL without documenting data lifecycle
- Over-provision capacity
- Create hot partitions
- Skip capacity mode justification

---

## 4. API Design Standards

| Standard Area           | Requirement                        | Priority | Validation              |
| ----------------------- | ---------------------------------- | -------- | ----------------------- |
| **Security Headers**    | [SECURITY_HEADERS_REQUIREMENTS]    | MUST     | Automated scanning      |
| **CORS Policy**         | [CORS_CONFIGURATION]               | MUST     | Security review         |
| **Rate Limiting**       | [RATE_LIMITING_STRATEGY]           | MUST     | Load testing            |
| **Request Size Limits** | [REQUEST_SIZE_LIMITS]              | MUST     | API gateway config      |
| **Error Responses**     | [ERROR_RESPONSE_FORMAT]            | MUST     | API testing             |
| Error Localization      | [ERROR_LOCALIZATION_POLICY]        | SHOULD   | i18n review             |
| **Authentication**      | [API_AUTHENTICATION_METHOD]        | MUST     | Security audit          |
| Token Validation        | [TOKEN_VALIDATION_REQUIREMENTS]    | MUST     | Every request           |
| **Authorization**       | [AUTHORIZATION_MECHANISM]          | MUST     | Scope-based             |
| **Input Validation**    | [INPUT_VALIDATION_STANDARDS]       | MUST     | Schema validation       |
| Output Sanitization     | [OUTPUT_SANITIZATION_REQUIREMENTS] | MUST     | XSS prevention          |
| **Content-Type Check**  | [CONTENT_TYPE_VALIDATION]          | MUST     | Request validation      |
| **API Versioning**      | [API_VERSIONING_STRATEGY]          | MUST     | URL path or header      |
| **Throttling**          | [THROTTLING_REQUIREMENTS]          | MUST     | DDoS protection         |
| Geographic Controls     | [GEO_ACCESS_CONTROLS]              | SHOULD   | Compliance requirements |

---

## 5. Security Architecture

| Security Layer            | Requirement                          | Priority | Implementation        |
| ------------------------- | ------------------------------------ | -------- | --------------------- |
| **Defense in Depth**      | [DEFENSE_IN_DEPTH_STRATEGY]          | MUST     | Multiple layers       |
| **Zero Trust**            | [ZERO_TRUST_PRINCIPLES]              | MUST     | Verify everything     |
| Network Segmentation      | [NETWORK_SEGMENTATION_REQUIREMENTS]  | MUST     | Isolated environments |
| **Identity Verification** | [IDENTITY_VERIFICATION_REQUIREMENTS] | MUST     | Every access          |
| **Security Monitoring**   | [SECURITY_MONITORING_REQUIREMENTS]   | MUST     | Real-time detection   |
| Threat Detection          | [THREAT_DETECTION_MECHANISM]         | MUST     | Automated alerts      |
| **Audit Logging**         | [AUDIT_LOGGING_REQUIREMENTS]         | MUST     | Immutable logs        |
| Security Metrics          | [SECURITY_METRICS_COLLECTION]        | SHOULD   | Dashboard monitoring  |
| **Encryption**            | [ENCRYPTION_STANDARDS]               | MUST     | At rest & in transit  |
| Key Management            | [KEY_MANAGEMENT_REQUIREMENTS]        | MUST     | Secure key rotation   |
