# Refactor Plan: Migrate UserRepository to DynamoDB Toolbox

**Date**: November 19, 2025  
**Feature**: feat-user-data-layer-model-repository  
**Current Status**: Complete with DocumentClient (96/100 quality, constitutional violation)  
**Target**: Migrate to DynamoDB Toolbox per constitutional requirements

---

## Constitutional Requirements

Per `.specify/memory/constitution/`:

- **core.md line 55**: "Database ORM | DynamoDB Toolbox for data modeling | foundation | MUST"
- **architecture.md line 39**: "Data Access Pattern | Repository pattern with DynamoDB Toolbox | feature-implementation | MUST"

**Current Violation**: Implementation uses `@aws-sdk/lib-dynamodb` (DocumentClient) instead of DynamoDB Toolbox.

---

## Current Implementation Analysis

### Files Using DocumentClient (Need Refactoring)

**1. `src/data/ddb/userRepository.ts`** (269 lines)

- **Current Dependencies**:
  ```typescript
  import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
  import {
    DynamoDBDocumentClient,
    GetCommand,
    PutCommand,
    UpdateCommand,
  } from '@aws-sdk/lib-dynamodb';
  import { docClient } from './client';
  ```
- **Current Methods**:
  - `getById()` - Uses `GetCommand`
  - `create()` - Uses `PutCommand`
  - `updateLastLogin()` - Uses `UpdateCommand`
  - `exists()` - Uses `GetCommand`
- **Pattern**: Direct command execution with manual type conversions

**2. `src/data/ddb/client.ts`** (Current)

- Exports `docClient` as DocumentClient instance
- Will need to export Table and Entity instances instead

**3. `src/data/ddb/userRepository.test.ts`** (404 lines)

- **Mocking Pattern**: Mocks `docClient.send()` method
- **Test Coverage**: 100% line coverage, 34 test cases
- Will need to mock Toolbox Entity methods

**4. `tests/contract/userRepository.contract.test.ts`**

- Validates method signatures
- Will need to verify Entity schema compliance

### Files NOT Needing Changes

- ✅ `src/models/user.ts` - TypeScript interfaces, no DynamoDB code
- ✅ `src/models/user.test.ts` - Pure model tests, no database operations
- ✅ `tests/contract/user.contract.test.ts` - Interface validation only
- ✅ `tests/contract/userProfile.contract.test.ts` - Interface validation only

---

## DynamoDB Toolbox 2.0.0 Architecture

### Key Concepts

**1. Table** - Defines DynamoDB table configuration

```typescript
import { Table } from 'dynamodb-toolbox';

const UsersTable = new Table({
  name: 'Users',
  partitionKey: 'PK',
  sortKey: 'SK',
  documentClient: docClient,
});
```

**2. Entity** - Defines schema and validation for items in a table

```typescript
import { Entity } from 'dynamodb-toolbox';

const UserEntity = new Entity({
  name: 'User',
  table: UsersTable,
  attributes: {
    id: { type: 'string', partitionKey: true },
    email: { type: 'string', required: true },
    // ... other attributes
  },
});
```

**3. Operations** - Type-safe CRUD methods

```typescript
// Get
const user = await UserEntity.get({ id: 'user-123' });

// Put
await UserEntity.put({
  id: 'user-123',
  email: 'user@example.com',
  // ... other fields
});

// Update
await UserEntity.update({
  id: 'user-123',
  lastLoginAt: new Date().toISOString(),
});
```

### Benefits vs DocumentClient

| Aspect            | DocumentClient            | DynamoDB Toolbox            |
| ----------------- | ------------------------- | --------------------------- |
| Type Safety       | Manual type assertions    | Compile-time validation     |
| Schema Validation | Manual validation         | Automatic schema validation |
| Key Construction  | Manual PK/SK construction | Automatic key generation    |
| Boilerplate       | High (commands, types)    | Low (declarative schema)    |
| Error Handling    | Generic AWS errors        | Entity-specific errors      |
| Testing           | Mock SDK commands         | Mock entity methods         |

---

## Refactoring Plan

### Phase 1: Research & Setup (30 minutes)

**Goal**: Understand DynamoDB Toolbox 2.0.0 API and prepare architecture

#### Task 1.1: Study DynamoDB Toolbox Documentation

- Read official docs: https://github.com/jeremydaly/dynamodb-toolbox
- Focus on v2.0.0 breaking changes from v1
- Review Entity schema definition API
- Understand Table configuration options
- Study PutItem, GetItem, UpdateItem equivalents

#### Task 1.2: Analyze Current Schema

- Current table: `Users` (from environment variable)
- Current keys: `{ id: string }` (partition key only)
- Current attributes: All fields from User interface
- No sort key (SK) currently used
- GSIs: None currently defined

**Decision Point**: Confirm table schema compatibility with Toolbox requirements

---

### Phase 2: Create DynamoDB Toolbox Infrastructure (45 minutes)

#### Task 2.1: Create Table Definition

**File**: `src/data/ddb/tables.ts` (NEW)

```typescript
/**
 * DynamoDB Toolbox Table Definitions
 *
 * Defines table configurations for DynamoDB access per constitutional standards.
 * Uses DynamoDB Toolbox for type-safe, schema-validated operations.
 */

import { Table } from 'dynamodb-toolbox';
import { docClient } from './client';
import { getConfig } from '../../lib/config';

const config = getConfig();

/**
 * Users Table Configuration
 *
 * Primary Key: id (partition key)
 * Sort Key: None
 * GSIs: None (to be added as needed)
 */
export const UsersTable = new Table({
  name: config.USERS_TABLE_NAME,
  partitionKey: 'id',
  documentClient: docClient,
});
```

**Testing**:

- Create `src/data/ddb/tables.test.ts`
- Verify table exports correctly
- Verify configuration loaded from environment

---

#### Task 2.2: Create User Entity Definition

**File**: `src/data/ddb/entities/userEntity.ts` (NEW)

```typescript
/**
 * User Entity Definition
 *
 * Defines the User entity schema using DynamoDB Toolbox.
 * Provides type-safe, validated CRUD operations for User records.
 *
 * Constitutional Compliance:
 * - Uses DynamoDB Toolbox per core.md line 55
 * - Implements type-safe data access per architecture.md line 39
 */

import { Entity } from 'dynamodb-toolbox';
import { UsersTable } from '../tables';
import { User } from '../../../models/user';

export const UserEntity = new Entity({
  name: 'User',
  table: UsersTable,

  attributes: {
    // Primary Key
    id: {
      type: 'string',
      partitionKey: true,
      required: true,
    },

    // User Fields
    email: {
      type: 'string',
      required: true,
    },

    username: {
      type: 'string',
      required: true,
    },

    firstName: {
      type: 'string',
      required: true,
    },

    lastName: {
      type: 'string',
      required: true,
    },

    phoneNumber: {
      type: 'string',
      required: false,
    },

    // Status & Verification
    status: {
      type: 'string',
      required: true,
      default: 'active',
    },

    emailVerified: {
      type: 'boolean',
      required: true,
      default: false,
    },

    // Timestamps
    createdAt: {
      type: 'string',
      required: true,
    },

    updatedAt: {
      type: 'string',
      required: true,
    },

    lastLoginAt: {
      type: 'string',
      required: false,
    },
  },
} as const);

/**
 * Type-safe User type derived from Entity schema
 */
export type UserEntityType = typeof UserEntity extends Entity<infer T>
  ? T
  : never;
```

**Testing**:

- Create `src/data/ddb/entities/userEntity.test.ts`
- Verify entity schema matches User interface
- Test attribute validation
- Test default values

---

### Phase 3: Refactor UserRepository (60 minutes)

#### Task 3.1: Update Repository Implementation

**File**: `src/data/ddb/userRepository.ts` (REFACTOR)

**Changes**:

1. **Update Imports**:

```typescript
// OLD
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { docClient } from './client';

// NEW
import { UserEntity } from './entities/userEntity';
import type { User } from '../../models/user';
import { logger } from '../../lib/logger';
```

2. **Refactor `getById()` Method**:

```typescript
// OLD
async getById(id: string): Promise<User | null> {
  const command = new GetCommand({
    TableName: this.tableName,
    Key: { id },
  });
  const response = await this.client.send(command);
  return response.Item ? (response.Item as User) : null;
}

// NEW
async getById(id: string): Promise<User | null> {
  try {
    const result = await UserEntity.get({ id });

    if (!result.Item) {
      logger.debug('User not found', { userId: id });
      return null;
    }

    return result.Item as User;
  } catch (error) {
    logger.error('Failed to get user by ID', { userId: id, error });
    throw new Error(`Failed to get user: ${(error as Error).message}`);
  }
}
```

3. **Refactor `create()` Method**:

```typescript
// OLD
async create(user: User): Promise<User> {
  const command = new PutCommand({
    TableName: this.tableName,
    Item: user,
  });
  await this.client.send(command);
  return user;
}

// NEW
async create(user: User): Promise<User> {
  try {
    await UserEntity.put(user);
    logger.info('User created successfully', { userId: user.id });
    return user;
  } catch (error) {
    logger.error('Failed to create user', { userId: user.id, error });
    throw new Error(`Failed to create user: ${(error as Error).message}`);
  }
}
```

4. **Refactor `updateLastLogin()` Method**:

```typescript
// OLD
async updateLastLogin(id: string, timestamp: string): Promise<void> {
  const command = new UpdateCommand({
    TableName: this.tableName,
    Key: { id },
    UpdateExpression: 'SET lastLoginAt = :timestamp, updatedAt = :timestamp',
    ExpressionAttributeValues: {
      ':timestamp': timestamp,
    },
  });
  await this.client.send(command);
}

// NEW
async updateLastLogin(id: string, timestamp: string): Promise<void> {
  try {
    await UserEntity.update({
      id,
      lastLoginAt: timestamp,
      updatedAt: timestamp,
    });
    logger.debug('User last login updated', { userId: id, timestamp });
  } catch (error) {
    logger.error('Failed to update last login', { userId: id, error });
    throw new Error(`Failed to update last login: ${(error as Error).message}`);
  }
}
```

5. **Refactor `exists()` Method**:

```typescript
// OLD
async exists(email: string): Promise<boolean> {
  // Note: Current implementation requires scan - not efficient
  // This should use GSI in production
  const command = new GetCommand({
    TableName: this.tableName,
    Key: { email }, // This won't work without GSI
  });
  const response = await this.client.send(command);
  return !!response.Item;
}

// NEW
async exists(email: string): Promise<boolean> {
  try {
    // Note: Still requires scan without GSI - document as technical debt
    // TODO: Add GSI on email field for efficient lookups
    const result = await UserEntity.scan({
      filters: [{ attr: 'email', eq: email }],
      limit: 1,
    });

    return result.Items && result.Items.length > 0;
  } catch (error) {
    logger.error('Failed to check user existence', { email, error });
    throw new Error(`Failed to check user existence: ${(error as Error).message}`);
  }
}
```

6. **Remove Constructor Dependencies**:

```typescript
// OLD
constructor(
  private readonly client: DynamoDBDocumentClient,
  private readonly tableName: string
) {}

// NEW
// No constructor needed - Entity handles client and table
```

**Complexity Note**: The `exists()` method currently uses a scan operation which is inefficient. This is existing technical debt from the DocumentClient implementation. Recommend creating a GSI on the email field in a future feature.

---

#### Task 3.2: Update Repository Export

**File**: `src/data/ddb/client.ts` (UPDATE)

```typescript
// OLD
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
export const docClient = DynamoDBDocumentClient.from(client);

// NEW - Keep docClient for backward compatibility with Table
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
export const docClient = DynamoDBDocumentClient.from(client);

// Export UserRepository instance using Toolbox
export { UserRepository } from './userRepository';
```

**File**: `src/data/ddb/index.ts` (NEW)

```typescript
/**
 * Data Access Layer - DynamoDB
 *
 * Exports repositories following constitutional standards:
 * - Repository pattern with DynamoDB Toolbox (architecture.md)
 * - Type-safe data access (core.md)
 */

export { UserRepository } from './userRepository';
export { UsersTable } from './tables';
export { UserEntity } from './entities/userEntity';
```

---

### Phase 4: Update Tests (90 minutes)

#### Task 4.1: Refactor UserRepository Unit Tests

**File**: `src/data/ddb/userRepository.test.ts` (REFACTOR)

**Changes**:

1. **Update Mocking Strategy**:

```typescript
// OLD - Mock DocumentClient
vi.mock('./client', () => ({
  docClient: {
    send: vi.fn(),
  },
}));

// NEW - Mock UserEntity
vi.mock('./entities/userEntity', () => ({
  UserEntity: {
    get: vi.fn(),
    put: vi.fn(),
    update: vi.fn(),
    scan: vi.fn(),
  },
}));
```

2. **Update Test Cases**:

**Example: getById() success case**

```typescript
// OLD
it('should return user when found', async () => {
  const mockUser: User = {
    /* ... */
  };
  (docClient.send as Mock).mockResolvedValueOnce({
    Item: mockUser,
  });

  const result = await repository.getById('user-123');
  expect(result).toEqual(mockUser);
  expect(docClient.send).toHaveBeenCalledWith(
    expect.objectContaining({
      input: {
        TableName: 'test-users',
        Key: { id: 'user-123' },
      },
    })
  );
});

// NEW
it('should return user when found', async () => {
  const mockUser: User = {
    /* ... */
  };
  (UserEntity.get as Mock).mockResolvedValueOnce({
    Item: mockUser,
  });

  const result = await repository.getById('user-123');
  expect(result).toEqual(mockUser);
  expect(UserEntity.get).toHaveBeenCalledWith({ id: 'user-123' });
});
```

**Apply similar updates to all 34 test cases**:

- Update mock calls from `docClient.send()` to `UserEntity.get/put/update/scan()`
- Update assertion expectations to match Toolbox API
- Maintain 100% line coverage
- Keep all edge case and error handling tests

#### Task 4.2: Update Contract Tests

**File**: `tests/contract/userRepository.contract.test.ts` (UPDATE)

**Add Toolbox-specific contract tests**:

```typescript
describe('UserRepository - DynamoDB Toolbox Compliance', () => {
  it('should use UserEntity for data access', () => {
    // Verify repository uses Toolbox Entity, not DocumentClient
    const repository = new UserRepository();
    expect(repository).toBeDefined();

    // Implementation should not expose DocumentClient
    expect((repository as any).client).toBeUndefined();
    expect((repository as any).docClient).toBeUndefined();
  });

  it('should have Entity schema matching User interface', () => {
    // Verify UserEntity attributes match User interface fields
    const entityAttributes = Object.keys(UserEntity.schema.attributes);
    const userFields = [
      'id',
      'email',
      'username',
      'firstName',
      'lastName',
      'phoneNumber',
      'status',
      'emailVerified',
      'createdAt',
      'updatedAt',
      'lastLoginAt',
    ];

    userFields.forEach((field) => {
      expect(entityAttributes).toContain(field);
    });
  });
});
```

---

### Phase 5: Testing & Validation (30 minutes)

#### Task 5.1: Run Test Suite

```bash
cd src
npm test
```

**Success Criteria**:

- ✅ All 221 tests passing (no regressions)
- ✅ 34 UserRepository tests passing with new mocks
- ✅ 100% line coverage for userRepository.ts maintained
- ✅ 100% coverage for user.ts maintained
- ✅ Contract tests passing with Toolbox validation

#### Task 5.2: Run Coverage Report

```bash
cd src
npm run test:coverage
```

**Verify**:

- `src/models/user.ts`: 100% coverage
- `src/data/ddb/userRepository.ts`: 100% coverage
- `src/data/ddb/entities/userEntity.ts`: 100% coverage (NEW)
- `src/data/ddb/tables.ts`: 100% coverage (NEW)

#### Task 5.3: Manual Integration Test

**Execute quickstart validation** (if you have local DynamoDB):

```bash
# Follow steps in specs/feat-user-data-layer-model-repository/quickstart.md
# Verify operations work with real DynamoDB Toolbox
```

---

### Phase 6: Documentation Updates (20 minutes)

#### Task 6.1: Update AUDIT.md

**File**: `specs/feat-user-data-layer-model-repository/AUDIT.md`

**Changes**:

- Update "Implementation Approach" section to mention DynamoDB Toolbox
- Change "Notable Issues" to remove constitutional violation (M001)
- Update "Quality Score" if coverage changes
- Add note: "Refactored to DynamoDB Toolbox on [date] for constitutional compliance"

#### Task 6.2: Update quickstart.md

**File**: `specs/feat-user-data-layer-model-repository/quickstart.md`

**Changes**:

- Update code examples to show Toolbox Entity usage
- Update import statements in examples
- Add note about constitutional compliance

#### Task 6.3: Update spec.md

**File**: `specs/feat-user-data-layer-model-repository/spec.md`

**Add note**:

```markdown
## Constitutional Compliance Note

**Original Input**: Specified DocumentClient usage  
**Constitutional Requirement**: DynamoDB Toolbox (per core.md line 55, architecture.md line 39)  
**Resolution**: Implementation refactored to use DynamoDB Toolbox on November 19, 2025  
**Impact**: No functional changes, improved type safety and consistency
```

---

## Implementation Checklist

### Phase 1: Research ✅

- [ ] Study DynamoDB Toolbox 2.0.0 API documentation
- [ ] Review Entity schema definition patterns
- [ ] Understand Table configuration options
- [ ] Review current UserRepository implementation

### Phase 2: Infrastructure ✅

- [ ] Create `src/data/ddb/tables.ts` with UsersTable
- [ ] Create `src/data/ddb/entities/userEntity.ts` with schema
- [ ] Create `src/data/ddb/index.ts` barrel export
- [ ] Add unit tests for table and entity

### Phase 3: Refactor Repository ✅

- [ ] Update `userRepository.ts` imports
- [ ] Refactor `getById()` to use `UserEntity.get()`
- [ ] Refactor `create()` to use `UserEntity.put()`
- [ ] Refactor `updateLastLogin()` to use `UserEntity.update()`
- [ ] Refactor `exists()` to use `UserEntity.scan()`
- [ ] Remove DocumentClient constructor dependency

### Phase 4: Update Tests ✅

- [ ] Update test mocking from DocumentClient to UserEntity
- [ ] Refactor all 34 test cases in `userRepository.test.ts`
- [ ] Update contract tests with Toolbox validation
- [ ] Verify 100% coverage maintained

### Phase 5: Validation ✅

- [ ] Run full test suite - all passing
- [ ] Run coverage report - 100% maintained
- [ ] Manual integration test (if available)
- [ ] Verify no TypeScript errors

### Phase 6: Documentation ✅

- [ ] Update AUDIT.md with refactoring note
- [ ] Update quickstart.md with Toolbox examples
- [ ] Add constitutional compliance note to spec.md
- [ ] Update README if needed

---

## Risk Assessment

### Low Risk

- ✅ Tests already provide 100% coverage
- ✅ Same functionality, different implementation
- ✅ Type safety improved with Toolbox
- ✅ No API contract changes (same methods, same signatures)

### Medium Risk

- ⚠️ DynamoDB Toolbox 2.0.0 is relatively new - may have undocumented quirks
- ⚠️ Mocking strategy changes significantly - test updates are extensive
- ⚠️ `exists()` method still uses scan (existing inefficiency, not new)

### Mitigation

- Comprehensive test coverage protects against regressions
- Contract tests verify interface compliance
- Phased approach allows early validation
- Can roll back if issues discovered

---

## Estimated Effort

| Phase             | Tasks  | Time           | Complexity |
| ----------------- | ------ | -------------- | ---------- |
| 1. Research       | 2      | 30 min         | Low        |
| 2. Infrastructure | 4      | 45 min         | Medium     |
| 3. Refactor Repo  | 6      | 60 min         | Medium     |
| 4. Update Tests   | 3      | 90 min         | High       |
| 5. Validation     | 3      | 30 min         | Low        |
| 6. Documentation  | 3      | 20 min         | Low        |
| **TOTAL**         | **21** | **~4.5 hours** | **Medium** |

**Note**: Estimate assumes familiarity with DynamoDB Toolbox. Add 1-2 hours if learning from scratch.

---

## Success Criteria

✅ **Functional**:

- All UserRepository methods work identically
- No breaking changes to public API
- Type safety maintained or improved

✅ **Quality**:

- All 221 tests passing
- 100% coverage for User model
- 100% coverage for UserRepository
- No TypeScript errors
- No linting errors

✅ **Constitutional**:

- Uses DynamoDB Toolbox per core.md line 55 ✅
- Uses Repository pattern per architecture.md line 39 ✅
- Type-safe data access implemented ✅

✅ **Documentation**:

- AUDIT.md updated
- quickstart.md updated
- spec.md annotated with compliance note

---

## Next Steps After Refactoring

1. **Merge to main**: Constitutional compliance achieved
2. **Phase 3 API Layer**: Proceed with GET /users/me endpoint
3. **Future Enhancement**: Add GSI on email field for efficient `exists()` lookup
4. **Future Enhancement**: Add update() method for full user profile updates

---

## References

- **DynamoDB Toolbox**: https://github.com/jeremydaly/dynamodb-toolbox
- **Constitution**: `.specify/memory/constitution/core.md`, `.specify/memory/constitution/architecture.md`
- **Current Implementation**: `src/data/ddb/userRepository.ts`
- **Package**: `dynamodb-toolbox@2.0.0` (already installed)
