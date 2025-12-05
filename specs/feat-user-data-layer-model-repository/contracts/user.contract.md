# Contract: User Model

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Type**: Type Definition / Interface Contract

## Purpose

Defines the contract for the enhanced User model with all required fields, type constraints, and behavior expectations. This contract ensures type safety and completeness for user data throughout the application.

---

## Interface Contract

```typescript
export interface User {
  // Identity fields
  id: string; // Cognito sub (partition key)
  email: string; // User email (unique)
  name: string; // Display name
  userPoolId: string; // Cognito pool ID

  // Status fields
  status: 'active' | 'inactive'; // Account status (literal type)
  emailVerified: boolean; // Email verification flag

  // Audit timestamps (ISO 8601 UTC strings)
  createdAt: string; // Creation timestamp
  updatedAt: string; // Last update timestamp
  lastLoginAt?: string; // Last login timestamp (optional)

  // Methods
  toUserProfile(): UserProfile; // Convert to public profile
}
```

---

## Contract Requirements

### Field Presence

**MUST HAVE** (Required fields):

- ✅ `id`: string
- ✅ `email`: string
- ✅ `name`: string
- ✅ `userPoolId`: string
- ✅ `status`: 'active' | 'inactive'
- ✅ `emailVerified`: boolean
- ✅ `createdAt`: string
- ✅ `updatedAt`: string
- ✅ `toUserProfile`: function

**MAY HAVE** (Optional fields):

- ⭕ `lastLoginAt`: string | undefined

### Field Type Constraints

| Field         | Type Constraint                     | Valid Examples                            | Invalid Examples                 |
| ------------- | ----------------------------------- | ----------------------------------------- | -------------------------------- |
| id            | Non-empty string                    | `"abc123-xyz"`                            | `""`, `null`                     |
| email         | String (format validated elsewhere) | `"user@example.com"`                      | `null`, `123`                    |
| name          | Non-empty string                    | `"John Doe"`                              | `""`, `null`                     |
| userPoolId    | String                              | `"ap-southeast-2_..."`                    | `null`                           |
| status        | Literal 'active' or 'inactive'      | `"active"`                                | `"pending"`, `null`              |
| emailVerified | Boolean                             | `true`, `false`                           | `"true"`, `1`, `null`            |
| createdAt     | ISO 8601 string                     | `"2025-01-19T00:00:00.000Z"`              | `"2025-01-19"`, timestamp number |
| updatedAt     | ISO 8601 string                     | `"2025-01-19T00:00:00.000Z"`              | Invalid format                   |
| lastLoginAt   | ISO 8601 string or undefined        | `"2025-01-19T12:00:00.000Z"`, `undefined` | `null`, `""`                     |

### Method Contracts

#### toUserProfile(): UserProfile

**Input**: None (operates on `this`)  
**Output**: UserProfile object  
**Behavior**:

- MUST return object with all UserProfile fields
- MUST exclude `status` field
- MUST exclude `userPoolId` field
- MUST preserve all other fields exactly
- MUST handle optional `lastLoginAt` correctly (include if present, omit if undefined)

---

## TypeScript Compilation Tests

These tests verify TypeScript type checking at compile time:

```typescript
// Valid: All required fields present
const validUser: User = {
  id: 'cognito-sub-123',
  email: 'test@example.com',
  name: 'Test User',
  userPoolId: 'pool-abc',
  status: 'active',
  emailVerified: true,
  createdAt: '2025-01-19T00:00:00.000Z',
  updatedAt: '2025-01-19T00:00:00.000Z',
  toUserProfile: () => ({} as UserProfile),
};

// Valid: Optional field omitted
const userWithoutLastLogin: User = {
  ...validUser,
  // lastLoginAt is optional
};

// Invalid: Missing required field (compilation error)
const invalidUser: User = {
  id: 'cognito-sub-123',
  email: 'test@example.com',
  // Missing 'name' field - should fail TypeScript compilation
};

// Invalid: Wrong type for status (compilation error)
const invalidStatus: User = {
  ...validUser,
  status: 'pending', // Not in literal type union
};

// Invalid: Wrong type for emailVerified (compilation error)
const invalidEmailVerified: User = {
  ...validUser,
  emailVerified: 'true', // String instead of boolean
};
```

---

## Runtime Validation Tests

See `tests/contract/user.contract.test.ts` for runtime validation tests.

**Test Scenarios**:

1. ✅ User object with all required fields passes type check
2. ✅ User object with optional `lastLoginAt` is valid
3. ✅ User object without `lastLoginAt` is valid
4. ✅ `status` must be exactly 'active' or 'inactive'
5. ✅ `emailVerified` must be boolean
6. ✅ All timestamp fields match ISO 8601 format
7. ✅ `toUserProfile()` excludes internal fields
8. ✅ `toUserProfile()` preserves public fields

---

## Backward Compatibility

This contract EXTENDS the previous User interface:

**Previous Contract** (Phase 1):

```typescript
interface User {
  email: string;
  name: string;
  userPoolId: string;
}
```

**Enhanced Contract** (Phase 2):

```typescript
interface User {
  // Existing fields (preserved)
  email: string;
  name: string;
  userPoolId: string;

  // New fields (required)
  id: string;
  status: 'active' | 'inactive';
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  toUserProfile(): UserProfile;
}
```

**Migration Strategy**: Existing code using subset of fields continues working.

---

## Related Contracts

- [UserProfile Contract](./userProfile.contract.ts) - Public API interface
- [UserRepository Contract](./userRepository.contract.ts) - Data access interface

---

_Contract version: 1.0.0_  
_Last updated: 2025-01-19_
