# Data Model: User Data Layer

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Phase**: 1 (Design & Contracts)

## Overview

This document defines the data models, interfaces, and validation rules for the User data layer, including the enhanced User model, UserProfile public interface, and UserRepository persistence layer.

---

## Entity: User (Enhanced Model)

### Purpose

Domain model representing a complete user profile with authentication metadata, status tracking, and audit timestamps. Used internally within the application for business logic and database operations.

### Interface Definition

```typescript
export interface User {
  // Identity fields
  id: string; // Cognito sub (immutable user identifier)
  email: string; // User email address (unique via EmailIndex GSI)
  name: string; // User display name
  userPoolId: string; // Cognito User Pool ID (internal reference)

  // Status fields
  status: 'active' | 'inactive'; // User account status
  emailVerified: boolean; // Email verification status

  // Audit timestamps (ISO 8601 UTC)
  createdAt: string; // Account creation timestamp
  updatedAt: string; // Last modification timestamp
  lastLoginAt?: string; // Most recent login timestamp (optional)

  // Methods
  toUserProfile(): UserProfile; // Convert to public profile
}
```

### Field Specifications

| Field           | Type                     | Required | Constraints                           | Default        | Source                        |
| --------------- | ------------------------ | -------- | ------------------------------------- | -------------- | ----------------------------- |
| `id`            | string                   | Yes      | Non-empty, matches Cognito sub format | -              | Cognito User Pool (sub claim) |
| `email`         | string                   | Yes      | Valid email format, unique            | -              | User registration             |
| `name`          | string                   | Yes      | Non-empty                             | -              | User registration             |
| `userPoolId`    | string                   | Yes      | Valid Cognito pool ID                 | -              | Environment config            |
| `status`        | `'active' \| 'inactive'` | Yes      | Must be literal type                  | `'active'`     | System-managed                |
| `emailVerified` | boolean                  | Yes      | -                                     | `false`        | Cognito sync                  |
| `createdAt`     | string                   | Yes      | ISO 8601 UTC format                   | Auto-generated | System timestamp              |
| `updatedAt`     | string                   | Yes      | ISO 8601 UTC format                   | Auto-generated | System timestamp              |
| `lastLoginAt`   | string                   | No       | ISO 8601 UTC format if present        | `undefined`    | Login event                   |

### Validation Rules

**Business Rules**:

1. `id` must be immutable after creation (DynamoDB partition key)
2. `email` must be unique across all users (enforced via EmailIndex GSI)
3. `status` transitions:
   - `active` ← default for new users
   - `active` → `inactive` (user deactivation)
   - `inactive` → `active` (user reactivation)
4. `emailVerified` synced from Cognito attribute
5. `createdAt` set once at user creation, immutable
6. `updatedAt` automatically updated on any field change
7. `lastLoginAt` updated only on successful authentication events

**Timestamp Validation**:

```typescript
// All timestamps must follow ISO 8601 format
const ISO_8601_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function isValidTimestamp(ts: string): boolean {
  return ISO_8601_REGEX.test(ts) && !isNaN(Date.parse(ts));
}
```

### State Transitions

```
[New User]
  ├─> status = 'active'
  ├─> emailVerified = false
  ├─> createdAt = NOW
  └─> updatedAt = NOW

[Email Verification]
  ├─> emailVerified = true
  └─> updatedAt = NOW

[User Login]
  ├─> lastLoginAt = NOW
  └─> updatedAt = NOW

[User Deactivation]
  ├─> status = 'inactive'
  └─> updatedAt = NOW

[User Reactivation]
  ├─> status = 'active'
  └─> updatedAt = NOW
```

### DynamoDB Mapping

**Table**: UsersTable  
**Partition Key**: `id` (Cognito sub)  
**GSI**: EmailIndex (partition key: `email`)

| Model Field   | DynamoDB Attribute | Type | Indexed         |
| ------------- | ------------------ | ---- | --------------- |
| id            | id                 | S    | PK              |
| email         | email              | S    | EmailIndex (PK) |
| name          | name               | S    | -               |
| userPoolId    | userPoolId         | S    | -               |
| status        | status             | S    | -               |
| emailVerified | emailVerified      | BOOL | -               |
| createdAt     | createdAt          | S    | -               |
| updatedAt     | updatedAt          | S    | -               |
| lastLoginAt   | lastLoginAt        | S    | - (optional)    |

---

## Entity: UserProfile (Public Interface)

### Purpose

Public-facing interface for user information safe for API responses. Excludes internal fields (status, userPoolId) that should not be exposed to clients. Used in REST API responses for `/users/me` and similar endpoints.

### Interface Definition

```typescript
export interface UserProfile {
  id: string; // User identifier (safe to expose)
  email: string; // User email
  name: string; // Display name
  emailVerified: boolean; // Verification status
  createdAt: string; // Account creation (ISO 8601)
  updatedAt: string; // Last update (ISO 8601)
  lastLoginAt?: string; // Last login (ISO 8601, optional)
}
```

### Field Mapping

| UserProfile Field | Source (User Model) | Included | Reason                     |
| ----------------- | ------------------- | -------- | -------------------------- |
| id                | id                  | ✅       | Public identifier          |
| email             | email               | ✅       | User's email               |
| name              | name                | ✅       | Display name               |
| emailVerified     | emailVerified       | ✅       | Public verification status |
| createdAt         | createdAt           | ✅       | Account age                |
| updatedAt         | updatedAt           | ✅       | Recent activity            |
| lastLoginAt       | lastLoginAt         | ✅       | Login tracking             |
| status            | status              | ❌       | **Internal only**          |
| userPoolId        | userPoolId          | ❌       | **Internal only**          |

### Conversion Logic

```typescript
function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    // Only include lastLoginAt if it exists
    ...(user.lastLoginAt && { lastLoginAt: user.lastLoginAt }),
  };
}
```

**Security Note**: Never expose `status` (reveals account state to potential attackers) or `userPoolId` (internal infrastructure detail).

---

## Repository: UserRepository

### Purpose

Data access object providing CRUD operations for User entities. Abstracts DynamoDB interactions using DocumentClient, handles errors gracefully, and manages table name configuration via environment variables.

### Interface Definition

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
   * Create new user record
   * @param user - Complete user object with all required fields
   * @throws Error if user already exists or DynamoDB operation fails
   */
  create(user: User): Promise<void>;

  /**
   * Update user's last login timestamp to current time
   * @param id - Cognito user sub
   * @throws Error if user not found or DynamoDB operation fails
   */
  updateLastLogin(id: string): Promise<void>;

  /**
   * Check if user exists in database
   * @param id - Cognito user sub
   * @returns true if user exists, false if not found
   * @throws Error if DynamoDB operation fails (not for "not found")
   */
  exists(id: string): Promise<boolean>;
}
```

### Method Specifications

#### 1. getById(id: string): Promise<User | null>

**Purpose**: Retrieve complete user record by Cognito sub

**DynamoDB Operation**: `GetCommand`

```typescript
const command = new GetCommand({
  TableName: this.tableName,
  Key: { id },
});
```

**Return Scenarios**:

- User found → Returns `User` object with all fields
- User not found → Returns `null`
- DynamoDB error → Throws `Error` with context

**Error Handling**:

```typescript
try {
  const result = await docClient.send(command);
  return result.Item ? (result.Item as User) : null;
} catch (error) {
  logger.error('Failed to get user', { id, error });
  throw new Error(`Failed to get user: ${error.message}`);
}
```

#### 2. create(user: User): Promise<void>

**Purpose**: Persist new user record with timestamps

**DynamoDB Operation**: `PutCommand`

```typescript
const command = new PutCommand({
  TableName: this.tableName,
  Item: {
    ...user,
    createdAt: dayjs().utc().toISOString(),
    updatedAt: dayjs().utc().toISOString(),
    status: user.status || 'active',
  },
  ConditionExpression: 'attribute_not_exists(id)', // Prevent overwrites
});
```

**Preconditions**:

- All required User fields must be present
- `id` must not already exist in table

**Postconditions**:

- User record created with timestamps
- `createdAt` and `updatedAt` set to current UTC time
- `status` defaults to `'active'` if not provided

**Error Handling**:

- `ConditionalCheckFailedException` → User already exists
- Other errors → DynamoDB operation failure

#### 3. updateLastLogin(id: string): Promise<void>

**Purpose**: Update lastLoginAt and updatedAt timestamps

**DynamoDB Operation**: `UpdateCommand`

```typescript
const now = dayjs().utc().toISOString();
const command = new UpdateCommand({
  TableName: this.tableName,
  Key: { id },
  UpdateExpression: 'SET lastLoginAt = :now, updatedAt = :now',
  ExpressionAttributeValues: {
    ':now': now,
  },
  ConditionExpression: 'attribute_exists(id)', // Ensure user exists
});
```

**Preconditions**:

- User with given `id` must exist

**Postconditions**:

- `lastLoginAt` updated to current UTC time
- `updatedAt` updated to current UTC time

**Error Handling**:

- `ConditionalCheckFailedException` → User not found
- Other errors → DynamoDB operation failure

#### 4. exists(id: string): Promise<boolean>

**Purpose**: Lightweight existence check without fetching full record

**DynamoDB Operation**: `GetCommand` with projection

```typescript
const command = new GetCommand({
  TableName: this.tableName,
  Key: { id },
  ProjectionExpression: 'id', // Only fetch primary key
});
```

**Return Scenarios**:

- User exists → Returns `true`
- User not found → Returns `false`
- DynamoDB error → Throws `Error`

**Performance Note**: Uses `ProjectionExpression` to minimize data transfer

---

## Access Patterns

### Pattern 1: Get User by Cognito Sub

**Use Case**: Retrieve user profile for authenticated requests  
**Method**: `getById(cognitoSub)`  
**Index**: Primary key (id)  
**Consistency**: Strong consistency  
**Latency**: ~10-20ms

### Pattern 2: Get User by Email

**Use Case**: Check if email already registered  
**Method**: Future enhancement (not in Phase 2)  
**Index**: EmailIndex GSI  
**Consistency**: Eventual consistency  
**Latency**: ~20-50ms

### Pattern 3: Create User on Signup

**Use Case**: Create user record after Cognito registration  
**Method**: `create(user)`  
**Index**: Primary key (id)  
**Latency**: ~20-30ms

### Pattern 4: Update Login Timestamp

**Use Case**: Track user activity on authentication  
**Method**: `updateLastLogin(cognitoSub)`  
**Index**: Primary key (id)  
**Latency**: ~20-30ms

### Pattern 5: Check User Existence

**Use Case**: Validate user before operations  
**Method**: `exists(cognitoSub)`  
**Index**: Primary key (id)  
**Latency**: ~10-15ms (projection only)

---

## Relationships

```
┌─────────────────┐
│  Cognito User   │ (External)
│   Pool (sub)    │
└────────┬────────┘
         │ 1:1
         │ (id = sub)
         ▼
┌─────────────────┐
│   User Model    │ (Internal)
│  (DynamoDB)     │
└────────┬────────┘
         │
         │ toUserProfile()
         ▼
┌─────────────────┐
│  UserProfile    │ (Public API)
│   Interface     │
└─────────────────┘

┌─────────────────┐
│ UserRepository  │ (Data Access)
│  (Persistence)  │
└────────┬────────┘
         │
         │ CRUD Operations
         ▼
┌─────────────────┐
│  DynamoDB       │
│  UsersTable     │
└─────────────────┘
```

### Dependency Flow

1. **Cognito** provides immutable `sub` → User `id`
2. **User** model has all fields → converts to **UserProfile**
3. **UserRepository** manages persistence → reads/writes **User** objects
4. **Controllers** use **UserRepository** → return **UserProfile** to clients

---

## Testing Considerations

### Unit Test Scenarios

**User Model Tests** (`user.test.ts`):

1. Create user with all required fields
2. Convert User to UserProfile (field exclusion)
3. Validate timestamp formats
4. Handle optional lastLoginAt field

**UserRepository Tests** (`userRepository.test.ts`):

1. getById returns user when found
2. getById returns null when not found
3. getById throws on DynamoDB error
4. create persists user with timestamps
5. create throws if user exists (conditional check)
6. create throws on DynamoDB error
7. updateLastLogin updates timestamps
8. updateLastLogin throws if user not found
9. updateLastLogin throws on DynamoDB error
10. exists returns true when user found
11. exists returns false when not found
12. exists throws on DynamoDB error

### Mock Strategy

```typescript
import { vi } from 'vitest';
import { docClient } from '../client';

vi.mock('../client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));

// In tests:
vi.mocked(docClient.send).mockResolvedValueOnce({ Item: mockUser });
```

---

## Performance Targets

| Operation       | Target Latency (p95) | Notes                                 |
| --------------- | -------------------- | ------------------------------------- |
| getById         | <100ms               | Strong consistency, direct key access |
| create          | <200ms               | Includes timestamp generation         |
| updateLastLogin | <200ms               | Update operation with condition       |
| exists          | <50ms                | Projection expression (minimal data)  |

### Optimization Notes

- All operations use primary key (no scans)
- `exists()` uses projection to minimize data transfer
- Timestamps generated in application layer (not DynamoDB)
- Repository constructor validates table name once (fail fast)

---

## Migration Strategy

### Backward Compatibility

The enhanced User interface extends the existing model:

**Before** (Phase 1):

```typescript
interface User {
  email: string;
  name: string;
  userPoolId: string;
}
```

**After** (Phase 2):

```typescript
interface User {
  // Existing fields (backward compatible)
  email: string;
  name: string;
  userPoolId: string;

  // New fields (required for new code)
  id: string;
  status: 'active' | 'inactive';
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;

  toUserProfile(): UserProfile;
}
```

### Migration Path

1. **Phase 2**: Add new fields to User interface
2. **Phase 3**: Update auth signup to create user records
3. **Phase 4**: Existing auth code continues working (uses subset of fields)
4. **Phase 5**: Gradually migrate existing code to use enhanced fields

**No Breaking Changes** for existing auth functionality ✓

---

## Security Considerations

1. **Field Exposure**:

   - ✅ UserProfile excludes `status` (prevents account enumeration)
   - ✅ UserProfile excludes `userPoolId` (internal infrastructure)
   - ✅ `id` (Cognito sub) is safe to expose (already in JWT)

2. **Access Control**:

   - Repository does NOT implement authorization
   - Controllers must verify user can access requested data
   - Enforce "users can only access own profile" at controller layer

3. **Data Validation**:

   - Repository trusts caller for email format validation
   - Repository validates required fields (throws if missing)
   - Timestamps generated server-side (not trusted from client)

4. **Error Messages**:
   - Generic errors for client responses ("User not found")
   - Detailed errors in server logs (with context)
   - Never expose DynamoDB internals to clients

---

## Next Phase

With data model and repository interface defined, proceed to:

1. Create contract test files (Phase 1 continuation)
2. Generate implementation tasks (Phase 2)
3. Implement User model enhancements
4. Implement UserRepository with full error handling
5. Achieve >90% test coverage

---

_Data model complete: 2025-01-19_
