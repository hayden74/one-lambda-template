# Constitution Architecture Standards

<!--
Section: architecture
Priority: high
Applies to: all projects
Dependencies: [core]
Version: 1.0.0
Last Updated: 2025-11-24
Project: Cogira Backend
Project Context: foundation | feature-implementation | production
-->

## 1. Architectural Principles

| Principle               | Description                              | Phase                  | Priority                 | Implementation                          |
| ----------------------- | ---------------------------------------- | ---------------------- | ------------------------ | --------------------------------------- |
| **Design Pattern**      | Layered Architecture for Lambda          | foundation             | MUST                     | Handler → Router → Service → Repository |
| Service Responsibility  | Single responsibility per service class  | MUST                   | One concern per service  |
| State Management        | Stateless Lambda functions               | MUST                   | No persistent state      |
| Component Separation    | Clear layer boundaries with interfaces   | MUST                   | Dependency injection     |
| Data Access Pattern     | Repository pattern with DynamoDB Toolbox | feature-implementation | MUST                     | Type-safe data access                   |
| Performance Constraints | Sub-200ms API response times             | SHOULD                 | P95 latency monitoring   |
| **Project Structure**   | Feature-based directory organization     | MUST                   | Group by business domain |
| **API Design**          | RESTful API design principles            | MUST                   | Resource-based URLs      |

---

## 2. Project Structure Standards

| Structure Type          | Organization                                   | Priority | Notes                                     |
| ----------------------- | ---------------------------------------------- | -------- | ----------------------------------------- |
| **Directory Layout**    | Feature-based structure                        | MUST     | Group by business domain                  |
| **Source Organization** | `src/features/{feature}/`                      | MUST     | Controllers, services, models per feature |
| **Infrastructure**      | `src/lib/` for infrastructure utilities        | MUST     | Cross-cutting infrastructure concerns     |
| **Data Layer**          | `src/data/` for shared repositories & entities | MUST     | Shared data access across features        |
| **Configuration**       | `src/lib/config.ts` for app configuration      | MUST     | Environment-specific configuration        |
| **Types Definition**    | `src/types/` for shared interfaces             | MUST     | TypeScript definitions                    |
| **Middleware**          | `src/lib/middy/` for Middy middleware          | MUST     | Reusable Lambda middleware                |

### Directory Structure Example

```
src/
├── features/           # Feature modules (business domains)
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── cognito.service.ts      # External service integration
│   │   ├── validators.ajv.ts
│   │   └── types.ts
│   └── users/
│       ├── users.controller.ts
│       ├── users.service.ts
│       └── types.ts
├── data/               # Shared data layer (DynamoDB entities & repositories)
│   ├── usersRepository.ts
│   ├── usersEntity.ts
│   └── ddb/
│       └── client.ts
├── lib/                # Infrastructure layer
│   ├── config.ts       # App configuration
│   ├── errors.ts       # Error handling
│   ├── http.ts         # HTTP utilities
│   ├── logger.ts       # Logging
│   ├── request.ts      # Request parsing
│   ├── router.ts       # Request routing
│   ├── metrics.ts      # CloudWatch metrics
│   └── middy/          # Middy middleware
│       ├── cors.ts
│       ├── errorHandler.ts
│       ├── securityHeaders.ts
│       └── validation.ts
├── types/              # Shared TypeScript types
└── tests/              # Cross-feature integration tests
```

### Naming Conventions

| Pattern           | Example              | When to Use                         |
| ----------------- | -------------------- | ----------------------------------- |
| Feature-prefixed  | `auth.controller.ts` | Feature-specific components         |
| Service name      | `cognito.service.ts` | External service integrations       |
| Repository suffix | `usersRepository.ts` | Data access layer components        |
| Entity suffix     | `usersEntity.ts`     | DynamoDB Toolbox entity definitions |
| Validator suffix  | `validators.ajv.ts`  | AJV JSON schema validators          |
| OpenAPI suffix    | `auth.openapi.ts`    | OpenAPI documentation per feature   |

---

## 3. Service Architecture

| Component        | Responsibility                        | Pattern                         | Notes                                  |
| ---------------- | ------------------------------------- | ------------------------------- | -------------------------------------- |
| **Handlers**     | Lambda event processing, HTTP routing | Internal router (lib/router.ts) | Thin controllers, delegate to services |
| **Services**     | Business logic, orchestration         | Functional module exports       | Pure functions, stateless operations   |
| **Repositories** | DynamoDB operations, data mapping     | Repository pattern (functional) | Abstract AWS SDK calls                 |
| **Models/DTOs**  | Type definitions, data validation     | TypeScript interfaces           | Immutable, validated structures        |
| **Validators**   | Input/output schema validation        | AJV + JSON Schema               | Runtime type checking                  |
| **Middleware**   | Auth, logging, error handling         | Middy middleware                | Composable, reusable Lambda middleware |

### Implementation Patterns

**Functional Module Pattern (Preferred):**

```typescript
// Service layer - business logic
export async function createUser(data: UserData): Promise<User> {
  // Business logic here
  return await userRepository.create(data);
}

// Repository layer - data access
export async function create(user: User): Promise<void> {
  await userRepository.put(user);
}
```

**Class Pattern (External Services):**

```typescript
// Use classes for external service integrations (AWS Cognito, etc.)
export class CognitoService {
  private client: CognitoIdentityProviderClient;

  async createUser(email: string, name: string): Promise<CognitoUser> {
    // AWS SDK calls
  }
}
```

### Service Flow Pattern

| Step | Layer      | Action                            | Validation         |
| ---- | ---------- | --------------------------------- | ------------------ |
| 1    | Handler    | Parse request, validate structure | Schema validation  |
| 2    | Service    | Execute business logic            | Business rules     |
| 3    | Repository | Persist/retrieve data             | Data integrity     |
| 4    | Handler    | Format response, handle errors    | Response structure |

### CRUD Operations Standard

| HTTP Method | Route Pattern          | Service Method    | Expected Behavior               |
| ----------- | ---------------------- | ----------------- | ------------------------------- |
| POST        | `/api/v1/resource`     | createResource()  | 201 Created with resource ID    |
| GET         | `/api/v1/resource/:id` | getResourceById() | 200 OK or 404 Not Found         |
| GET         | `/api/v1/resource`     | listResources()   | 200 OK with paginated results   |
| PATCH       | `/api/v1/resource/:id` | updateResource()  | 200 OK or 404 Not Found         |
| DELETE      | `/api/v1/resource/:id` | deleteResource()  | 204 No Content or 404 Not Found |

---

## 4. Database Design Standards

| Guideline             | Requirement                                         | Priority    | When Required              |
| --------------------- | --------------------------------------------------- | ----------- | -------------------------- |
| **Primary Keys**      | UUID v4 or composite keys                           | MUST        | All DynamoDB tables        |
| Partition Key Design  | High-cardinality, evenly distributed                | MUST        | Avoid hot partitions       |
| Sort Key Design       | Access pattern based (timestamp, type)              | SHOULD      | Enable range queries       |
| **Secondary Indexes** | Max 2 GSIs per table, justify each                  | CONDITIONAL | Alternative query patterns |
| Index Justification   | Document query pattern and RCU/WCU cost             | MUST        | Before creating GSI/index  |
| **TTL Configuration** | Use for sessions, cache, temporary data             | MUST        | Transient data             |
| TTL Documentation     | Document data lifecycle and retention               | MUST        | When TTL is used           |
| **Capacity Mode**     | On-demand for variable, provisioned for predictable | MUST        | All tables                 |
| On-Demand Mode        | Use for <40% utilization patterns                   | SHOULD      | Variable load patterns     |
| Provisioned Mode      | Use for >40% consistent utilization                 | SHOULD      | Consistent load patterns   |

### Database Prohibitions (WON'T)

- Create indexes without justification
- Use TTL without documenting data lifecycle
- Over-provision capacity
- Create hot partitions
- Skip capacity mode justification

---

## 5. API Design Standards

| Standard Area           | Requirement                                    | Priority | Validation                          |
| ----------------------- | ---------------------------------------------- | -------- | ----------------------------------- |
| **Security Headers**    | Security headers on all responses              | MUST     | Middy securityHeaders middleware    |
| **CORS Policy**         | Restricted origins, credentials handling       | MUST     | Middy cors middleware + API Gateway |
| **Rate Limiting**       | API Gateway throttling                         | MUST     | API Gateway configuration           |
| **Request Size Limits** | 10MB max payload, configurable                 | MUST     | Middy requestSizeLimit middleware   |
| **Error Responses**     | Standardized JSON error format                 | MUST     | Middy errorHandler middleware       |
| Error Localization      | Accept-Language header support                 | SHOULD   | Custom Middy middleware             |
| **Authentication**      | Required on protected routes (JWT via Cognito) | MUST     | API Gateway JWT Authorizer          |
| Token Validation        | Validate JWT tokens via API Gateway authorizer | MUST     | API Gateway + Lambda context        |
| **Authorization**       | Role/attribute-based access control            | MUST     | Claims-based policy enforcement     |
| **Input Validation**    | JSON schema validation with AJV                | MUST     | Middy validation middleware         |
| Output Sanitization     | JSON sanitization, no HTML output              | MUST     | Response building (lib/http.ts)     |
| **Content-Type Check**  | Validate application/json requests             | MUST     | Middy contentTypeValidator          |
| **API Versioning**      | URL path versioning (/api/v1/)                 | MUST     | Router path configuration           |
| **Throttling**          | API Gateway throttling                         | MUST     | API Gateway DefaultRouteSettings    |
| Geographic Controls     | CloudFront geo-restrictions                    | SHOULD   | AWS configuration                   |

### Middy Middleware Stack

Standard middleware stack applied to all Lambda handlers:

1. `correlationId` - Generate/extract correlation ID for request tracing
2. `metrics` - CloudWatch custom metrics collection
3. `securityHeaders` - Apply security headers to all responses
4. `cors` - CORS policy enforcement
5. `requestSizeLimit` - Enforce payload size limits
6. `contentTypeValidator` - Validate Content-Type header
7. `validation` - AJV JSON schema validation
8. `errorHandler` - Standardized error response formatting

---

## 6. Security Architecture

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
