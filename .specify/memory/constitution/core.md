# Constitution Core Standards

<!--
Section: core
Priority: critical
Applies to: all projects
Version: 1.0.0
Last Updated: 2025-11-24
Project: Cogira Backend
Project Context: foundation | feature-implementation | production
-->

## 1. Technology Stack Standards

| Component              | Requirement                                  | Phase                  | Priority                     | Notes                     |
| ---------------------- | -------------------------------------------- | ---------------------- | ---------------------------- | ------------------------- |
| **Runtime**            | Node.js                                      | foundation             | MUST                         | LTS version (18.x+)       |
| Runtime Security       | Regular security updates                     | MUST                   | Mandatory compliance         |
| Runtime Optimization   | Performance monitoring with clinic.js        | SHOULD                 | Performance best practice    |
| Runtime Monitoring     | Node.js Inspector for debugging              | SHOULD                 | Observability                |
| Runtime Enhancement    | Worker threads for CPU tasks                 | COULD                  | Optional feature             |
| **Language**           | TypeScript 5.x+                              | MUST                   | Primary language             |
| Language Strictness    | Strict mode enabled in tsconfig              | MUST                   | Type safety/strict mode      |
| Language Linting       | ESLint + TypeScript ESLint rules             | MUST                   | Code quality                 |
| Language Best Practice | Async/await patterns, proper typing          | SHOULD                 | Recommended patterns         |
| Language Documentation | TSDoc comments for public APIs               | SHOULD                 | Code documentation           |
| Language Optional      | Advanced TypeScript features                 | COULD                  | Advanced features            |
| **Compute Platform**   | AWS Lambda                                   | MUST                   | All deployments              |
| Compute Security       | IAM least privilege, VPC isolation           | MUST                   | Security compliance          |
| Compute Config         | SAM template configuration                   | MUST                   | Standard configuration       |
| Compute Optimization   | Cold start optimization                      | SHOULD                 | Performance tuning           |
| Compute Monitoring     | CloudWatch metrics & alarms                  | SHOULD                 | Health checks                |
| **Database**           | DynamoDB + DAX                               | feature-implementation | MUST                         | NoSQL with caching        |
| Database ORM           | DynamoDB Toolbox for data modeling           | foundation             | MUST                         | Type-safe data operations |
| Database Backup        | Point-in-time recovery enabled               | MUST                   | Data protection              |
| Database Security      | IAM-based access control                     | MUST                   | Access control               |
| Database Optimization  | Proper partition key design                  | SHOULD                 | Query performance            |
| Database Monitoring    | CloudWatch metrics monitoring                | SHOULD                 | Health metrics               |
| Database Optional      | DynamoDB Streams for events                  | COULD                  | Advanced features            |
| **HTTP Client**        | Standard HTTP client via shared wrapper      | SHOULD                 | e.g., Axios if needed        |
| **File Storage**       | AWS S3 with presigned URL workflow           | feature-implementation | MUST                         | Lambda-safe uploads       |
| **API Documentation**  | OpenAPI 3 fragments per feature + merged doc | feature-implementation | MUST (when endpoints change) | Fragment-based docs       |
| **Configuration**      | dotenv + AWS SSM Parameter Store             | MUST                   | Environment management       |

### Technology Prohibitions (WON'T without RFC)

- Alternative runtimes without formal RFC approval
- Non-LTS Node.js versions in production
- JavaScript without TypeScript type checking
- `any` type usage without explicit justification
- Alternative compute platforms (containers, EC2, etc.)
- Synchronous blocking operations in main thread
- Non-DynamoDB databases without RFC approval
- Alternative databases without RFC approval

### API Documentation Guidelines

**When to create OpenAPI fragments:**

- ✅ New HTTP endpoints (any method)
- ✅ Modifying endpoint contracts (path, request/response schema, parameters)
- ✅ Authentication requirement changes

**When to skip OpenAPI fragments:**

- ❌ Internal service refactoring (no API changes)
- ❌ Repository/database changes (no API impact)
- ❌ Business logic updates (same contract)
- ❌ Performance optimizations (no contract change)

**Pattern**: Each feature with endpoints has `{domain}.openapi.ts` that exports a fragment. Main `src/docs/openapi.ts` imports and merges all fragments.

---

## 2. Coding Standards

| Area                 | Standard                               | Phase                  | Enforcement | Validation          |
| -------------------- | -------------------------------------- | ---------------------- | ----------- | ------------------- |
| **Language**         | TypeScript strict mode enabled         | foundation             | MUST        | Automated linting   |
| **Type Safety**      | No `any` types without justification   | foundation             | MUST        | Compile-time        |
| **Async Patterns**   | Promise-based async/await only         | foundation             | MUST        | Code review         |
| **Modularity**       | ES6 modules, clear exports             | foundation             | MUST        | Architecture review |
| **Error Handling**   | Structured error objects with codes    | foundation             | MUST        | Automated linting   |
| **Logging**          | Winston + CloudWatch; structured JSON  | foundation             | MUST        | Automated scanning  |
| **Secrets**          | AWS SSM/Secrets Manager only           | production             | MUST        | Secret scanning     |
| **Validation**       | AJV for JSON schema validation         | foundation             | SHOULD      | Security review     |
| **DTOs/Models**      | DynamoDB Toolbox entities with types   | feature-implementation | MUST        | Code review         |
| **Code Formatting**  | Prettier + ESLint for consistency      | foundation             | MUST        | Pre-commit hooks    |
| **Rate Limiting**    | API Gateway/WAF throttling             | feature-implementation | MUST        | DDoS protection     |
| **Security Headers** | Enforce standard HTTP security headers | foundation             | MUST        | Automated scanning  |

### Error Handling Example

```typescript
try {
  const result = await operation();
  return result;
} catch (error) {
  logger.error('Operation failed', { correlationId, error });
  throw error;
}
```

### Core Requirements

- **Logging**: Structured format, correlation ID, no secrets, consistent field names
- **Secrets**: No plaintext in code/env/logs/errors
- **Validation**: Validate/sanitize all external inputs, type & boundary checking
- **DTOs**: Clear naming, type annotations, immutability preferred, validation methods

---

## 3. API Versioning Standards

| Versioning Aspect | Requirement                                | Priority | Notes                     |
| ----------------- | ------------------------------------------ | -------- | ------------------------- |
| **Strategy**      | URL path versioning (e.g., /api/v1/)       | MUST     | Clear semantic versioning |
| Version support   | Support previous version during transition | MUST     | Minimum 6 months          |
| Breaking changes  | Document all breaking changes              | MUST     | In CHANGELOG and docs     |
| Deprecation       | Deprecate endpoints before removal         | MUST     | Minimum 3 months notice   |
| Migration guides  | Provide guides for major versions          | SHOULD   | With code examples        |

---

## 4. Foundation Project Requirements

### MUST Have (Foundation Phase)

- Basic project structure and directory organization
- TypeScript configuration with strict mode
- ESLint configuration (eslint.config.js or .eslintrc.json)
- Prettier configuration
- Winston logging setup with CloudWatch integration
- Middy middleware framework setup
- Security headers and CORS middleware
- Pre-commit hooks for code quality
- CI/CD pipeline with build and deploy automation
- SAM template with environment configurations
- DynamoDB Toolbox dependency (for future use)

### SHOULD Have (Foundation Phase)

- AJV validation middleware template (for teams to use)
- Authentication middleware template (for teams to use)
- Foundation usage documentation

### MUST NOT Have (Foundation Phase)

- Business feature implementations
- Specific DynamoDB tables or schemas
- Authentication for non-existent features
- Integration tests for non-existent APIs
- Production secrets or live configurations
- Feature-specific rate limiting
- Business-specific DTOs or models

### COULD Have (Foundation Phase)

- Example feature implementation
- Advanced middleware templates
- Performance monitoring setup

---

## 5. Enforcement and Validation

| Standard Area      | Enforcement Level | Validation Method     | Automated | Frequency     |
| ------------------ | ----------------- | --------------------- | --------- | ------------- |
| Language Standards | Mandatory         | Linting + Compilation | Yes       | Every commit  |
| Type Safety        | Mandatory         | Compile-time          | Yes       | Every commit  |
| Error Handling     | Mandatory         | Linting + Review      | Partial   | Every commit  |
| Logging            | Mandatory         | Automated scanning    | Yes       | Every commit  |
| Secrets            | Mandatory         | Secret scanning       | Yes       | Every commit  |
| Input Validation   | Mandatory         | Security review       | Partial   | Per PR        |
| Versioning         | Mandatory         | Automated checks      | Yes       | Every release |
| Architecture       | Mandatory         | Architecture review   | No        | Per feature   |
