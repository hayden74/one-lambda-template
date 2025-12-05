# Research: User Data Layer with Model and Repository

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Phase**: 0 (Research & Technical Decisions)

## Overview

This document captures technical research and design decisions for implementing the User data layer with enhanced model fields and repository pattern for DynamoDB access.

---

## Research Areas

### 1. DynamoDB DocumentClient v3 Patterns

**Current Usage Analysis**:

- Existing file: `src/data/ddb/client.ts` exports `docClient` singleton
- Uses `@aws-sdk/lib-dynamodb` with `DynamoDBDocumentClient.from()`
- Marshall options configured: `removeUndefinedValues: true`, `convertClassInstanceToMap: true`
- Environment variables: `ENDPOINT_OVERRIDE` or `DDB_ENDPOINT` for local testing

**Best Practices Identified**:

- Use `GetCommand`, `PutCommand`, `UpdateCommand`, `QueryCommand` from `@aws-sdk/lib-dynamodb`
- Call `docClient.send(command)` for all operations
- Handle AWS SDK v3 errors with try/catch
- Type responses with expected item structures

**Mock Strategy for Testing**:

```typescript
import { vi } from 'vitest';
import { docClient } from './client';

vi.mock('./client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));
```

**Decision**: Use existing `docClient` singleton, implement commands per operation

**Rationale**:

- Consistent with existing codebase patterns
- Avoids duplicate client instantiation
- Existing marshall options are appropriate for our use case

**Alternatives Considered**:

- Create new DynamoDB client instance (rejected: unnecessary duplication)
- Use low-level `DynamoDBClient` (rejected: requires manual marshalling)

---

### 2. Repository Pattern Implementation

**Pattern Analysis**:

- Repository abstracts data access logic
- Provides clean interface for domain operations
- Enables easy mocking/testing of business logic

**Method Signature Decisions**:

| Method            | Signature                             | Return Type  | Rationale                                        |
| ----------------- | ------------------------------------- | ------------ | ------------------------------------------------ |
| `getById`         | `(id: string): Promise<User \| null>` | User or null | Null indicates "not found" vs error for failures |
| `create`          | `(user: User): Promise<void>`         | Void         | Success or throw; no return value needed         |
| `updateLastLogin` | `(id: string): Promise<void>`         | Void         | Updates timestamp, no return value               |
| `exists`          | `(id: string): Promise<boolean>`      | Boolean      | Simple existence check                           |

**Error Handling Strategy**:

```typescript
try {
  const result = await docClient.send(command);
  // process result
} catch (error) {
  logger.error('DynamoDB operation failed', { error, context });
  throw new Error(`Repository operation failed: ${error.message}`);
}
```

**Decision**: Return `null` for not-found cases, throw errors for failures

**Rationale**:

- Clear distinction between "not found" (expected) and "error" (unexpected)
- Aligns with common repository patterns in TypeScript/JavaScript
- Avoids forcing try/catch for normal "not found" scenarios

**Alternatives Considered**:

- Return `Result<T, E>` wrapper type (rejected: adds complexity, not idiomatic JS)
- Always throw for not found (rejected: forces try/catch everywhere)
- Return `undefined` vs `null` (rejected: `null` is more explicit for "checked but absent")

---

### 3. Timestamp Management

**Current Codebase Analysis**:

- `dayjs` library is already included in dependencies
- Used in mocks at `src/__mocks__/dayjs.ts`
- Provides reliable UTC handling and ISO 8601 formatting

**Timestamp Requirements**:

- ISO 8601 format: `YYYY-MM-DDTHH:mm:ss.SSSZ`
- UTC timezone for consistency
- Generated automatically on create (createdAt, updatedAt)
- Updated automatically on modifications (updatedAt)
- Optional lastLoginAt updated on login events

**Implementation Approach**:

```typescript
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

const timestamp = dayjs().utc().toISOString();
// Result: "2025-01-19T12:34:56.789Z"
```

**Decision**: Use `dayjs().utc().toISOString()` for all timestamp generation

**Rationale**:

- Already in project dependencies (no new deps)
- Provides UTC handling (critical for multi-region apps)
- ISO 8601 standard format
- Chainable API for easy testing

**Alternatives Considered**:

- Native `new Date().toISOString()` (acceptable but less flexible for testing)
- Unix timestamps (rejected: not human-readable in DynamoDB console)
- Date strings without time (rejected: loses precision for audit trails)

---

### 4. User Model Backward Compatibility

**Current Implementation**:

```typescript
export interface User {
  email: string;
  name: string;
  userPoolId: string;
}

export class UserModel implements User { ... }
```

**Enhancement Strategy**:

- Extend existing `User` interface with new required fields
- Keep `UserModel` class for backward compatibility
- Add new fields to constructor (with defaults where appropriate)
- Add `toUserProfile()` method to interface

**Migration Path**:

```typescript
// Existing code continues to work
const user = new UserModel(email, name, userPoolId);

// New code uses enhanced fields
const enhancedUser: User = {
  ...user,
  id: cognitoSub,
  status: 'active',
  emailVerified: false,
  createdAt: dayjs().utc().toISOString(),
  updatedAt: dayjs().utc().toISOString(),
};
```

**Decision**: Extend existing interface, maintain UserModel class

**Rationale**:

- Minimizes breaking changes to existing auth code
- Gradual migration path for existing usages
- TypeScript will catch missing fields at compile time

**Alternatives Considered**:

- Create UserV2 interface (rejected: confusing to have two user types)
- Complete rewrite (rejected: breaks existing functionality)
- Separate internal vs external User types (rejected: unnecessary at this stage)

---

### 5. Table Name Configuration

**Environment Variable Pattern**:

- `template.yaml` defines: `USERS_TABLE_NAME: !Ref UsersTable`
- Lambda runtime injects via `process.env.USERS_TABLE_NAME`
- Repository reads at construction time

**Implementation Approach**:

```typescript
export class UserRepository {
  private tableName: string;

  constructor() {
    const tableName = process.env.USERS_TABLE_NAME;
    if (!tableName) {
      throw new Error('USERS_TABLE_NAME environment variable not set');
    }
    this.tableName = tableName;
  }
}
```

**Decision**: Read from environment at repository construction, fail fast if missing

**Rationale**:

- Fails immediately if misconfigured (easier debugging)
- Constructor runs once per Lambda cold start (efficient)
- Explicit error message guides troubleshooting
- Allows override in tests via `process.env`

**Alternatives Considered**:

- Pass table name to each method (rejected: repetitive, error-prone)
- Hardcode table name (rejected: not configurable across environments)
- Lazy load on first access (rejected: delays error detection)

---

### 6. UserProfile Interface Design

**Public API Requirements**:

- Exclude internal fields: `status`, `userPoolId`
- Include all user-facing fields: `id`, `email`, `name`, `emailVerified`, timestamps
- Safe for external API responses
- Derived from User model

**Interface Definition**:

```typescript
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}
```

**Conversion Method**:

```typescript
function toUserProfile(): UserProfile {
  return {
    id: this.id,
    email: this.email,
    name: this.name,
    emailVerified: this.emailVerified,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    ...(this.lastLoginAt && { lastLoginAt: this.lastLoginAt }),
  };
}
```

**Decision**: Separate UserProfile interface with explicit field mapping

**Rationale**:

- Clear security boundary (internal vs external data)
- Type-safe conversion with compile-time checking
- Self-documenting API contract
- Prevents accidental exposure of sensitive fields

**Alternatives Considered**:

- Use `Omit<User, 'status' | 'userPoolId'>` (rejected: implicit, easy to forget updates)
- Generic serialize/deserialize functions (rejected: loses type safety)
- Same interface for internal and external (rejected: security risk)

---

## Summary of Technical Decisions

| Decision Area           | Choice                                  | Primary Reason                 |
| ----------------------- | --------------------------------------- | ------------------------------ |
| **DocumentClient**      | Reuse existing `src/data/ddb/client.ts` | Consistency with codebase      |
| **Repository Returns**  | `null` for not-found, throw for errors  | Clear distinction, idiomatic   |
| **Timestamps**          | `dayjs().utc().toISOString()`           | Already in deps, UTC support   |
| **Model Compatibility** | Extend existing User interface          | Minimize breaking changes      |
| **Table Name**          | Read from env at construction           | Fail fast, explicit errors     |
| **Public Interface**    | Separate UserProfile interface          | Security boundary, type safety |

---

## Open Questions Resolved

1. **Q: Should repository methods log operations?**  
   A: Yes, use existing logger with structured context (userId, operation, table)

2. **Q: Handle partial updates or full overwrites?**  
   A: updateLastLogin uses UpdateCommand for partial update; create uses PutCommand for full write

3. **Q: Support batch operations?**  
   A: Not in initial implementation (YAGNI); can add BatchGetItem/BatchWriteItem later if needed

4. **Q: Cache repository results?**  
   A: Not in data layer (separation of concerns); caching layer can be added above repository

5. **Q: Validate email format in repository?**  
   A: No, validation is caller's responsibility; repository focuses on persistence

---

## Dependencies Confirmed

- ✅ `@aws-sdk/lib-dynamodb` v3.x - already in package.json
- ✅ `@aws-sdk/client-dynamodb` v3.x - already in package.json
- ✅ `vitest` v2.1.8 - already in package.json
- ✅ `dayjs` - already in package.json
- ✅ UsersTable - created in Phase 1 (feat-users-dynamodb-table-for-user-profiles)
- ✅ USERS_TABLE_NAME - configured in template.yaml

**No New Dependencies Required** ✓

---

## Next Phase

With all technical decisions documented, proceed to **Phase 1: Design & Contracts** to define data models, contracts, and test scenarios.

---

_Research complete: 2025-01-19_
