# Contract: UserRepository Interface

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Type**: Data Access Object Contract

## Purpose

Defines the contract for UserRepository, which provides CRUD operations for User entities. This interface abstracts DynamoDB interactions, handles errors consistently, and manages persistence concerns independently from business logic.

---

## Interface Contract

```typescript
export interface IUserRepository {
  /**
   * Retrieve user by ID (Cognito sub)
   * @param id - Cognito user sub (partition key)
   * @returns User object if found, null if not found
   * @throws Error if DynamoDB operation fails
   */
  getById(id: string): Promise<User | null>;

  /**
   * Create new user record with timestamps
   * @param user - Complete user object with all required fields
   * @throws Error if user already exists or DynamoDB operation fails
   */
  create(user: User): Promise<void>;

  /**
   * Update user's last login timestamp to current UTC time
   * @param id - Cognito user sub
   * @throws Error if user not found or DynamoDB operation fails
   */
  updateLastLogin(id: string): Promise<void>;

  /**
   * Check if user exists in database
   * @param id - Cognito user sub
   * @returns true if user exists, false if not found
   * @throws Error if DynamoDB operation fails
   */
  exists(id: string): Promise<boolean>;
}
```

---

## Method Contracts

### getById(id: string): Promise<User | null>

**Purpose**: Retrieve complete user record by Cognito sub (partition key)

**Input Contract**:

- `id`: Non-empty string, must be valid Cognito sub format

**Output Contract**:
| Scenario | Return Value | Behavior |
|----------|--------------|----------|
| User found | `User` object | Returns complete user with all fields |
| User not found | `null` | Indicates absence (not an error) |
| DynamoDB error | Throws `Error` | Network/service failure |
| Invalid id | Throws `Error` | Validation failure |

**Guarantees**:

- ✅ Returns exactly one User or null (never undefined)
- ✅ Returned User has all required fields populated
- ✅ Timestamps are valid ISO 8601 format
- ✅ Throws descriptive error with context on failure

**Error Scenarios**:

```typescript
// User not found - returns null (NOT an error)
const user = await repo.getById('non-existent-id');
// user === null

// DynamoDB error - throws Error
try {
  const user = await repo.getById('valid-id');
} catch (error) {
  // error.message includes context: "Failed to get user: ..."
}
```

---

### create(user: User): Promise<void>

**Purpose**: Persist new user record with auto-generated timestamps

**Input Contract**:

- `user`: Complete User object with all required fields
- `user.id`: Must not already exist in database
- `user.createdAt` and `user.updatedAt`: Will be overwritten with current time

**Output Contract**:
| Scenario | Return Value | Behavior |
|----------|--------------|----------|
| Success | `void` | User persisted, timestamps generated |
| User exists | Throws `Error` | ConditionalCheckFailedException |
| Invalid user | Throws `Error` | Missing required fields |
| DynamoDB error | Throws `Error` | Service failure |

**Side Effects**:

- ✅ `createdAt` set to current UTC time (overrides input)
- ✅ `updatedAt` set to current UTC time (overrides input)
- ✅ `status` defaults to `'active'` if not provided
- ✅ All fields persisted to DynamoDB UsersTable

**Guarantees**:

- ✅ Atomic operation (succeeds completely or fails completely)
- ✅ Prevents overwrites (conditional expression on `id`)
- ✅ Timestamps always reflect creation time, not input values

**Error Scenarios**:

```typescript
// Duplicate user - throws Error
try {
  await repo.create(existingUser);
} catch (error) {
  // error.message: "User already exists" or similar
}

// Missing required field - throws Error
try {
  await repo.create({ id: '123' } as User); // Incomplete
} catch (error) {
  // DynamoDB error or validation error
}
```

---

### updateLastLogin(id: string): Promise<void>

**Purpose**: Update lastLoginAt and updatedAt to current UTC time

**Input Contract**:

- `id`: Non-empty string, must reference existing user

**Output Contract**:
| Scenario | Return Value | Behavior |
|----------|--------------|----------|
| Success | `void` | Timestamps updated |
| User not found | Throws `Error` | ConditionalCheckFailedException |
| Invalid id | Throws `Error` | Validation failure |
| DynamoDB error | Throws `Error` | Service failure |

**Side Effects**:

- ✅ `lastLoginAt` set to current UTC time
- ✅ `updatedAt` set to current UTC time
- ✅ All other fields remain unchanged

**Guarantees**:

- ✅ Updates only timestamp fields (no other modifications)
- ✅ Uses UpdateCommand for efficiency (partial update)
- ✅ Conditional on user existence (fails if user deleted)

**Error Scenarios**:

```typescript
// User not found - throws Error
try {
  await repo.updateLastLogin('non-existent-id');
} catch (error) {
  // error.message indicates user not found
}
```

---

### exists(id: string): Promise<boolean>

**Purpose**: Lightweight check for user existence without fetching full record

**Input Contract**:

- `id`: Non-empty string

**Output Contract**:
| Scenario | Return Value | Behavior |
|----------|--------------|----------|
| User exists | `true` | User found in database |
| User not found | `false` | User absent (not an error) |
| DynamoDB error | Throws `Error` | Service failure |

**Guarantees**:

- ✅ Returns boolean (never null or undefined)
- ✅ Uses projection expression (only fetches `id` field)
- ✅ More efficient than `getById()` for existence checks
- ✅ Does NOT throw for "not found" (returns false)

**Performance**:

- Uses `ProjectionExpression: 'id'` to minimize data transfer
- Typically 2-3x faster than `getById()` for existence checks

**Error Scenarios**:

```typescript
// User not found - returns false (NOT an error)
const userExists = await repo.exists('non-existent-id');
// userExists === false

// DynamoDB error - throws Error
try {
  const exists = await repo.exists('valid-id');
} catch (error) {
  // error.message includes context
}
```

---

## Error Handling Contract

### Error Consistency

All methods MUST follow this error handling pattern:

```typescript
try {
  const result = await docClient.send(command);
  // Process result
} catch (error) {
  logger.error('Operation failed', {
    operation: 'getById',
    userId: id,
    error: error.message,
    tableName: this.tableName,
  });
  throw new Error(`Repository operation failed: ${error.message}`);
}
```

**Guarantees**:

- ✅ All errors logged with context before re-throwing
- ✅ Error messages include operation name and relevant IDs
- ✅ Original error message preserved in thrown error
- ✅ No sensitive data (tokens, passwords) in error messages

### Error Types

| Error Scenario           | Error Type    | Message Pattern                                   |
| ------------------------ | ------------- | ------------------------------------------------- |
| User not found (getById) | `null` return | N/A (not an error)                                |
| User not found (update)  | `Error`       | "User not found" or conditional check failed      |
| User already exists      | `Error`       | "User already exists" or conditional check failed |
| Invalid input            | `Error`       | "Invalid input: ..."                              |
| DynamoDB failure         | `Error`       | "DynamoDB operation failed: ..."                  |
| Missing table name       | `Error`       | "USERS_TABLE_NAME environment variable not set"   |

---

## Configuration Contract

### Environment Variables

**Required**:

- `USERS_TABLE_NAME`: DynamoDB table name (must be set, fails at construction if missing)

**Optional**:

- `ENDPOINT_OVERRIDE`: DynamoDB endpoint for local testing
- `DDB_ENDPOINT`: Alternative endpoint variable

### Constructor Contract

```typescript
class UserRepository implements IUserRepository {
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

**Guarantees**:

- ✅ Fails fast if environment variable missing
- ✅ Validates configuration at instantiation (not first use)
- ✅ Clear error message for misconfiguration
- ✅ Constructor called once per Lambda cold start

---

## Performance Contract

### Latency Targets (p95)

| Method          | Target Latency | Notes                          |
| --------------- | -------------- | ------------------------------ |
| getById         | <100ms         | Strong consistency, direct key |
| create          | <200ms         | Includes timestamp generation  |
| updateLastLogin | <200ms         | Update with condition          |
| exists          | <50ms          | Projection only, minimal data  |

### Optimization Guarantees

- ✅ All operations use primary key (no table scans)
- ✅ `exists()` uses projection expression (minimal data transfer)
- ✅ No N+1 query patterns
- ✅ Repository constructor runs once per Lambda cold start

---

## Testing Contract

### Unit Test Requirements

All methods MUST have unit tests covering:

1. **Happy Path**:

   - Method succeeds with valid input
   - Correct data transformation
   - Proper return value

2. **Error Path**:

   - DynamoDB errors caught and re-thrown
   - Appropriate error messages
   - Error logging occurs

3. **Edge Cases**:
   - Not found scenarios (null vs throw)
   - Empty/invalid input
   - Optional field handling

### Mock Contract

Tests MUST mock DocumentClient:

```typescript
import { vi } from 'vitest';
import { docClient } from './client';

vi.mock('./client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));

// In test:
vi.mocked(docClient.send).mockResolvedValueOnce({ Item: mockUser });
```

**Test Coverage Target**: >90%

---

## Related Contracts

- [User Contract](./user.contract.md) - Data model specification
- [UserProfile Contract](./userProfile.contract.md) - Public API interface

---

_Contract version: 1.0.0_  
_Last updated: 2025-01-19_
