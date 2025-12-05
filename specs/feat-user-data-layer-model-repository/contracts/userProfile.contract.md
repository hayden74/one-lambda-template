# Contract: UserProfile Interface

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Type**: Public API Interface Contract

## Purpose

Defines the contract for the UserProfile interface, which represents user information safe for external API responses. This interface explicitly excludes internal fields (status, userPoolId) to prevent information leakage.

---

## Interface Contract

```typescript
export interface UserProfile {
  id: string; // User identifier (Cognito sub)
  email: string; // User email address
  name: string; // Display name
  emailVerified: boolean; // Email verification status
  createdAt: string; // Account creation timestamp (ISO 8601)
  updatedAt: string; // Last update timestamp (ISO 8601)
  lastLoginAt?: string; // Last login timestamp (ISO 8601, optional)
}
```

---

## Contract Requirements

### Included Fields (Safe for Public API)

- ✅ `id` - User identifier (already in JWT, safe to expose)
- ✅ `email` - User's email address
- ✅ `name` - User's display name
- ✅ `emailVerified` - Public verification status
- ✅ `createdAt` - Account creation date
- ✅ `updatedAt` - Last profile update
- ✅ `lastLoginAt` - Last login tracking (optional)

### Excluded Fields (Internal Only)

- ❌ `status` - Account status (security risk if exposed)
- ❌ `userPoolId` - Infrastructure detail (no client benefit)

**Security Rationale**:

- `status` field reveals account state, enabling account enumeration attacks
- `userPoolId` is an internal implementation detail with no client value

---

## Field Specifications

| Field         | Type    | Required | Format         | Purpose                |
| ------------- | ------- | -------- | -------------- | ---------------------- |
| id            | string  | Yes      | Cognito sub    | Public user identifier |
| email         | string  | Yes      | Email format   | User contact           |
| name          | string  | Yes      | Display string | User identification    |
| emailVerified | boolean | Yes      | true/false     | Trust indicator        |
| createdAt     | string  | Yes      | ISO 8601 UTC   | Account age            |
| updatedAt     | string  | Yes      | ISO 8601 UTC   | Recent activity        |
| lastLoginAt   | string  | No       | ISO 8601 UTC   | Login tracking         |

---

## Conversion Contract

UserProfile MUST be derived from User model via `toUserProfile()` method:

```typescript
// Implementation contract
class UserModel implements User {
  toUserProfile(): UserProfile {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      emailVerified: this.emailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      // Conditional inclusion of optional field
      ...(this.lastLoginAt && { lastLoginAt: this.lastLoginAt }),
    };
  }
}
```

**Guarantees**:

1. No internal fields leak into UserProfile
2. All public fields are copied
3. Optional fields handled correctly
4. Type-safe at compile time

---

## TypeScript Type Tests

```typescript
// Valid: All required fields
const validProfile: UserProfile = {
  id: 'cognito-sub-123',
  email: 'user@example.com',
  name: 'John Doe',
  emailVerified: true,
  createdAt: '2025-01-19T00:00:00.000Z',
  updatedAt: '2025-01-19T00:00:00.000Z',
};

// Valid: With optional lastLoginAt
const profileWithLogin: UserProfile = {
  ...validProfile,
  lastLoginAt: '2025-01-19T12:00:00.000Z',
};

// Invalid: Contains internal fields (compilation error)
const invalidProfile: UserProfile = {
  ...validProfile,
  status: 'active', // ❌ Not in UserProfile
  userPoolId: 'pool-123', // ❌ Not in UserProfile
};

// Invalid: Missing required field (compilation error)
const incompleteProfile: UserProfile = {
  id: 'cognito-sub-123',
  email: 'user@example.com',
  // Missing 'name' field
};
```

---

## Runtime Validation Tests

See `tests/contract/userProfile.contract.test.ts` for runtime tests.

**Test Scenarios**:

1. ✅ UserProfile has all required fields
2. ✅ UserProfile does NOT have `status` field
3. ✅ UserProfile does NOT have `userPoolId` field
4. ✅ UserProfile can have optional `lastLoginAt`
5. ✅ All timestamps are valid ISO 8601 format
6. ✅ Conversion from User to UserProfile works correctly
7. ✅ toUserProfile() handles missing `lastLoginAt` correctly

---

## API Response Example

```json
{
  "id": "abc123-xyz789-cognito-sub",
  "email": "john.doe@example.com",
  "name": "John Doe",
  "emailVerified": true,
  "createdAt": "2025-01-15T10:30:00.000Z",
  "updatedAt": "2025-01-19T14:22:00.000Z",
  "lastLoginAt": "2025-01-19T14:22:00.000Z"
}
```

**Note**: `status` and `userPoolId` are NEVER included in API responses.

---

## Security Guarantees

### What UserProfile MUST NOT Expose

1. **Account Status** (`status`):

   - ❌ Reveals whether account is active/inactive
   - ❌ Enables account enumeration attacks
   - ❌ No legitimate client use case

2. **Infrastructure IDs** (`userPoolId`):
   - ❌ Exposes internal AWS Cognito configuration
   - ❌ No client benefit
   - ❌ Potential security reconnaissance vector

### What UserProfile CAN Safely Expose

1. **User Identifier** (`id`):

   - ✅ Already present in JWT claims (sub)
   - ✅ Non-sequential, cryptographically random
   - ✅ Required for client-side caching

2. **Email Verification** (`emailVerified`):

   - ✅ Publicly visible status (user already knows)
   - ✅ Useful for UI state (show verification banner)

3. **Timestamps** (`createdAt`, `updatedAt`, `lastLoginAt`):
   - ✅ General activity indicators
   - ✅ No sensitive information
   - ✅ Useful for UI (account age, recent activity)

---

## Related Contracts

- [User Contract](./user.contract.md) - Full internal model
- [UserRepository Contract](./userRepository.contract.md) - Data access interface

---

_Contract version: 1.0.0_  
_Last updated: 2025-01-19_
