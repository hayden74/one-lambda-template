# Quickstart: User Data Layer Validation

**Feature**: feat-user-data-layer-model-repository  
**Date**: 2025-01-19  
**Purpose**: Step-by-step validation guide for User model and UserRepository implementation

---

## Prerequisites

Before starting validation:

- [x] Phase 1 infrastructure complete (UsersTable created in DynamoDB)
- [x] Phase 2 implementation complete (User model and UserRepository code written)
- [x] All tests written and passing
- [x] Node.js 22.x environment available
- [x] AWS credentials configured (for DynamoDB access)

---

## Quick Validation (5 minutes)

### Step 1: Install Dependencies

```powershell
cd C:\Users\2020175\source\repos\cogira-backend\src
npm install
```

**Expected Output**: All dependencies installed without errors

---

### Step 2: Run Unit Tests

```powershell
npm test -- user.test.ts userRepository.test.ts
```

**Expected Output**:

```
✓ src/models/user.test.ts (X tests)
✓ src/data/ddb/userRepository.test.ts (Y tests)

Test Files  2 passed (2)
Tests       XX passed (XX)
Duration    XXXms
```

**Validation Checklist**:

- [x] All user model tests pass
- [x] All user repository tests pass
- [x] No test failures or errors
- [x] Tests run in <2 seconds

---

### Step 3: Check Test Coverage

```powershell
npm test -- --coverage user.ts userRepository.ts
```

**Expected Coverage**:

```
File                    | % Stmts | % Branch | % Funcs | % Lines
------------------------|---------|----------|---------|--------
models/user.ts          |   >90   |   >90    |   100   |   >90
data/ddb/userRepository.ts | >90  |   >90    |   100   |   >90
```

**Validation Checklist**:

- [x] Statement coverage >90%
- [x] Branch coverage >90%
- [x] Function coverage 100%
- [x] Line coverage >90%

---

## Comprehensive Validation (15 minutes)

### Step 4: Validate User Model

#### 4.1 Test User Interface Compliance

```typescript
// Create test file: src/models/user.validation.ts
import { User, UserProfile } from './user';

const testUser: User = {
  id: 'test-cognito-sub-123',
  email: 'test@example.com',
  name: 'Test User',
  userPoolId: 'ap-southeast-2_test',
  status: 'active',
  emailVerified: true,
  createdAt: '2025-01-19T00:00:00.000Z',
  updatedAt: '2025-01-19T00:00:00.000Z',
  lastLoginAt: '2025-01-19T12:00:00.000Z',
  toUserProfile: function () {
    return {} as UserProfile;
  },
};

console.log('✓ User interface validated');
```

**Run**:

```powershell
npx tsx src/models/user.validation.ts
```

**Expected**: No TypeScript compilation errors

#### 4.2 Test toUserProfile() Conversion

```typescript
// Add to validation file
const profile = testUser.toUserProfile();

// Validate included fields
console.assert(profile.id === testUser.id, 'id preserved');
console.assert(profile.email === testUser.email, 'email preserved');
console.assert(profile.name === testUser.name, 'name preserved');
console.assert(
  profile.emailVerified === testUser.emailVerified,
  'emailVerified preserved'
);
console.assert(profile.createdAt === testUser.createdAt, 'createdAt preserved');
console.assert(profile.updatedAt === testUser.updatedAt, 'updatedAt preserved');
console.assert(
  profile.lastLoginAt === testUser.lastLoginAt,
  'lastLoginAt preserved'
);

// Validate excluded fields
console.assert(!('status' in profile), 'status excluded');
console.assert(!('userPoolId' in profile), 'userPoolId excluded');

console.log('✓ toUserProfile() conversion validated');
```

---

### Step 5: Validate UserRepository

#### 5.1 Verify Environment Configuration

```powershell
# Set test environment variable
$env:USERS_TABLE_NAME = "UsersTable-Test"

# Verify repository initialization
node -e "const { UserRepository } = require('./src/data/ddb/userRepository'); new UserRepository(); console.log('✓ Repository initialized')"
```

**Expected**: Repository initializes without errors

#### 5.2 Test Repository Methods (with Mocks)

```typescript
// src/data/ddb/userRepository.validation.ts
import { describe, it, expect, vi } from 'vitest';
import { UserRepository } from './userRepository';
import { docClient } from './client';

vi.mock('./client');

// Test getById
const mockUser = {
  id: 'test-123',
  email: 'test@example.com',
  name: 'Test',
  userPoolId: 'pool',
  status: 'active',
  emailVerified: true,
  createdAt: '2025-01-19T00:00:00.000Z',
  updatedAt: '2025-01-19T00:00:00.000Z',
};

vi.mocked(docClient.send).mockResolvedValueOnce({ Item: mockUser });

const repo = new UserRepository();
const user = await repo.getById('test-123');

console.assert(user !== null, 'User found');
console.assert(user.id === 'test-123', 'Correct user returned');
console.log('✓ getById() validated');
```

**Run**:

```powershell
npx vitest run src/data/ddb/userRepository.validation.ts
```

---

### Step 6: Integration Validation (Optional)

If DynamoDB Local or AWS account available:

#### 6.1 Create Test User

```typescript
// integration-test.ts
import { UserRepository } from './src/data/ddb/userRepository';
import dayjs from 'dayjs';

process.env.USERS_TABLE_NAME = 'UsersTable'; // Your table name
process.env.ENDPOINT_OVERRIDE = 'http://localhost:8000'; // If using DynamoDB Local

const repo = new UserRepository();

const testUser = {
  id: `test-${Date.now()}`,
  email: `test-${Date.now()}@example.com`,
  name: 'Integration Test User',
  userPoolId: 'test-pool',
  status: 'active' as const,
  emailVerified: false,
  createdAt: dayjs().utc().toISOString(),
  updatedAt: dayjs().utc().toISOString(),
  toUserProfile: () => ({} as any),
};

await repo.create(testUser);
console.log('✓ User created');

const retrieved = await repo.getById(testUser.id);
console.assert(retrieved !== null, 'User retrieved');
console.log('✓ User retrieved');

const exists = await repo.exists(testUser.id);
console.assert(exists === true, 'User exists');
console.log('✓ User existence confirmed');

await repo.updateLastLogin(testUser.id);
console.log('✓ Last login updated');

const updated = await repo.getById(testUser.id);
console.assert(updated.lastLoginAt !== undefined, 'Last login timestamp set');
console.log('✓ Integration tests passed');
```

**Run**:

```powershell
npx tsx integration-test.ts
```

---

## Validation Checklist

### Code Quality

- [ ] TypeScript compilation succeeds with no errors
- [ ] ESLint passes with no violations
- [ ] No console.log statements in production code
- [ ] All imports resolve correctly
- [ ] No unused variables or imports

### Unit Tests

- [ ] User model tests pass (100%)
- [ ] UserRepository tests pass (100%)
- [ ] All error scenarios covered
- [ ] All edge cases covered (optional fields, null returns)
- [ ] Mock strategy works correctly

### Coverage Metrics

- [ ] Statement coverage >90% for user.ts
- [ ] Statement coverage >90% for userRepository.ts
- [ ] Branch coverage >90% for both files
- [ ] Function coverage 100% for both files

### Functional Validation

- [ ] User interface has all required fields
- [ ] UserProfile excludes internal fields (status, userPoolId)
- [ ] toUserProfile() conversion works correctly
- [ ] Repository getById() returns User or null
- [ ] Repository create() persists user with timestamps
- [ ] Repository updateLastLogin() updates timestamps
- [ ] Repository exists() returns boolean
- [ ] Error handling works (logs + throws)

### Performance Validation

- [ ] Unit tests run in <2 seconds
- [ ] No memory leaks in test suite
- [ ] Repository methods don't block unnecessarily

---

## Troubleshooting

### Issue: "USERS_TABLE_NAME not set" Error

**Solution**:

```powershell
$env:USERS_TABLE_NAME = "UsersTable"
```

Or add to `env/test.env`:

```
USERS_TABLE_NAME=UsersTable
```

---

### Issue: Tests Fail with "Cannot find module"

**Solution**:

```powershell
cd src
npm install
npm run build  # If using build step
```

---

### Issue: Coverage Below 90%

**Solution**:

1. Check which lines are uncovered:
   ```powershell
   npm test -- --coverage --reporter=html
   # Open coverage/index.html
   ```
2. Add tests for uncovered branches
3. Ensure error handling paths are tested

---

### Issue: Mock Not Working

**Solution**:

```typescript
// Ensure mock is before import
vi.mock('./client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));

// Then import
import { docClient } from './client';
```

---

## Success Criteria

All validation steps pass:

- ✅ All unit tests pass (>90% coverage)
- ✅ TypeScript compilation succeeds
- ✅ User model interface complete
- ✅ UserProfile excludes internal fields
- ✅ Repository methods work as expected
- ✅ Error handling tested
- ✅ Performance acceptable (<2s for tests)

**Status**: Ready for Phase 3 (API Layer Integration)

---

## Next Steps

After successful validation:

1. **Phase 3**: Implement `/users/me` endpoint controller
2. **Phase 4**: Update auth signup to create user records
3. **Phase 5**: Write integration tests
4. **Phase 6**: Update OpenAPI documentation
5. **Phase 7**: Deploy and manual test

---

_Quickstart guide version: 1.0.0_  
_Last updated: 2025-01-19_
