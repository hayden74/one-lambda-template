<!--
Copyright (c) Github Speckit
MIT License
-->

# Tasks: User Data Layer with Model and Repository

**Feature**: feat-user-data-layer-model-repository  
**Branch**: `feat-user-data-layer-model-repository`  
**Input**: Design documents from `C:\Users\2020175\source\repos\cogira-backend\specs\feat-user-data-layer-model-repository\`  
**Prerequisites**: ✅ plan.md, ✅ research.md, ✅ data-model.md, ✅ contracts/, ✅ quickstart.md

---

## Task Overview

**Total Tasks**: 23  
**Estimated Time**: 6-8 hours (1-2 development sessions)  
**Parallel Tasks**: 8 tasks marked [P] can run independently  
**Critical Path**: Tests → Models → Repository → Validation

---

## Phase 1: Contract Tests (TDD - Write First, Must Fail)

**Goal**: Create contract test files that define expected behavior. These tests will fail initially.

- [ ] **T001** [P] Create contract test for User model in `tests/contract/user.contract.test.ts`

  - **File**: `tests/contract/user.contract.test.ts`
  - **Description**: Write tests verifying User interface has all required fields (id, email, name, userPoolId, status, emailVerified, createdAt, updatedAt, lastLoginAt?)
  - **Test Cases**:
    - User object with all required fields compiles successfully
    - Status field accepts only 'active' or 'inactive' literal types
    - emailVerified is boolean type
    - All timestamp fields are string type (ISO 8601)
    - Optional lastLoginAt field can be undefined
  - **Expected**: Tests fail (User interface not yet enhanced)
  - **Time**: 30 min

- [ ] **T002** [P] Create contract test for UserProfile interface in `tests/contract/userProfile.contract.test.ts`

  - **File**: `tests/contract/userProfile.contract.test.ts`
  - **Description**: Write tests verifying UserProfile excludes internal fields (status, userPoolId)
  - **Test Cases**:
    - UserProfile has id, email, name, emailVerified, timestamps
    - UserProfile does NOT have status field
    - UserProfile does NOT have userPoolId field
    - toUserProfile() method converts User to UserProfile correctly
    - Optional lastLoginAt handled in conversion
  - **Expected**: Tests fail (UserProfile interface not yet created)
  - **Time**: 20 min

- [ ] **T003** [P] Create contract test for UserRepository interface in `tests/contract/userRepository.contract.test.ts`
  - **File**: `tests/contract/userRepository.contract.test.ts`
  - **Description**: Write tests verifying UserRepository has all required methods with correct signatures
  - **Test Cases**:
    - getById(id: string) returns Promise<User | null>
    - create(user: User) returns Promise<void>
    - updateLastLogin(id: string) returns Promise<void>
    - exists(id: string) returns Promise<boolean>
    - Constructor validates USERS_TABLE_NAME environment variable
  - **Expected**: Tests fail (UserRepository not yet created)
  - **Time**: 30 min

---

## Phase 2: User Model Enhancement

**Goal**: Extend existing User interface with new fields and add UserProfile interface.

**Dependencies**: Must complete before Phase 3 (repository needs User interface)

- [ ] **T004** Enhance User interface with new required fields in `src/models/user.ts`

  - **File**: `src/models/user.ts`
  - **Description**: Add new fields to existing User interface
  - **Changes**:
    - Add `id: string` (Cognito sub)
    - Add `status: 'active' | 'inactive'` (literal type union)
    - Add `emailVerified: boolean`
    - Add `createdAt: string` (ISO 8601 timestamp)
    - Add `updatedAt: string` (ISO 8601 timestamp)
    - Add `lastLoginAt?: string` (optional timestamp)
  - **Backward Compatibility**: Keep existing fields (email, name, userPoolId)
  - **Expected**: TypeScript compilation succeeds, existing code continues working
  - **Time**: 15 min

- [ ] **T005** Add UserProfile interface definition in `src/models/user.ts`

  - **File**: `src/models/user.ts`
  - **Description**: Create UserProfile interface for public API responses
  - **Fields**: id, email, name, emailVerified, createdAt, updatedAt, lastLoginAt?
  - **Exclude**: status, userPoolId (internal fields)
  - **Export**: Export UserProfile interface for use in controllers
  - **Expected**: UserProfile interface available for import
  - **Time**: 10 min

- [ ] **T006** Implement toUserProfile() method on User interface in `src/models/user.ts`

  - **File**: `src/models/user.ts`
  - **Description**: Add method to User interface that converts to UserProfile
  - **Implementation**:
    ```typescript
    toUserProfile(): UserProfile {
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
  - **Expected**: Method excludes status and userPoolId, handles optional lastLoginAt
  - **Time**: 15 min

- [ ] **T007** Update user.test.ts with tests for enhanced User model in `src/models/user.test.ts`
  - **File**: `src/models/user.test.ts`
  - **Description**: Add test cases for new User fields and toUserProfile() method
  - **Test Cases**:
    - User object with all new fields (id, status, emailVerified, timestamps)
    - Status defaults to 'active' for new users
    - Timestamp fields are valid ISO 8601 format
    - toUserProfile() excludes status and userPoolId
    - toUserProfile() includes all public fields
    - toUserProfile() handles missing lastLoginAt
  - **Expected**: All tests pass, coverage >90% for user.ts
  - **Time**: 30 min

---

## Phase 3: UserRepository Implementation

**Goal**: Create repository with CRUD methods for DynamoDB operations.

**Dependencies**: Requires Phase 2 complete (User interface must be enhanced)

- [ ] **T008** Create userRepository.ts with IUserRepository interface in `src/data/ddb/userRepository.ts`

  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Create repository skeleton with interface and constructor
  - **Implementation**:
    - Define IUserRepository interface with 4 methods
    - Create UserRepository class implementing interface
    - Constructor validates USERS_TABLE_NAME environment variable (fail fast)
    - Store tableName as private field
    - Import docClient from './client'
  - **Expected**: Repository class compiles, constructor throws if env var missing
  - **Time**: 20 min

- [ ] **T009** Implement getById() method in `src/data/ddb/userRepository.ts`

  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Implement getById(id: string): Promise<User | null>
  - **Implementation**:
    - Use GetCommand from '@aws-sdk/lib-dynamodb'
    - Return User object if found, null if not found
    - Log errors with context (userId, operation, tableName)
    - Re-throw errors with descriptive message
  - **Error Handling**: Try/catch with logger.error() before re-throw
  - **Expected**: Returns User or null, throws on DynamoDB error
  - **Time**: 30 min

- [ ] **T010** Implement create() method in `src/data/ddb/userRepository.ts`

  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Implement create(user: User): Promise<void>
  - **Implementation**:
    - Use PutCommand from '@aws-sdk/lib-dynamodb'
    - Generate createdAt and updatedAt with dayjs().utc().toISOString()
    - Default status to 'active' if not provided
    - Use ConditionExpression: 'attribute_not_exists(id)' to prevent overwrites
    - Log errors with context
  - **Error Handling**: ConditionalCheckFailedException for duplicates
  - **Expected**: Creates user with timestamps, throws if duplicate
  - **Time**: 30 min

- [ ] **T011** Implement updateLastLogin() method in `src/data/ddb/userRepository.ts`

  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Implement updateLastLogin(id: string): Promise<void>
  - **Implementation**:
    - Use UpdateCommand from '@aws-sdk/lib-dynamodb'
    - Update lastLoginAt and updatedAt to current UTC time
    - UpdateExpression: 'SET lastLoginAt = :now, updatedAt = :now'
    - ConditionExpression: 'attribute_exists(id)' to ensure user exists
    - Log errors with context
  - **Error Handling**: ConditionalCheckFailedException if user not found
  - **Expected**: Updates timestamps, throws if user doesn't exist
  - **Time**: 25 min

- [ ] **T012** Implement exists() method in `src/data/ddb/userRepository.ts`

  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Implement exists(id: string): Promise<boolean>
  - **Implementation**:
    - Use GetCommand with ProjectionExpression: 'id'
    - Return true if Item exists, false if not
    - Log errors with context (not for "not found")
  - **Optimization**: ProjectionExpression minimizes data transfer
  - **Expected**: Returns boolean, throws on DynamoDB error (not for "not found")
  - **Time**: 20 min

- [ ] **T013** Add JSDoc documentation to all UserRepository methods in `src/data/ddb/userRepository.ts`
  - **File**: `src/data/ddb/userRepository.ts`
  - **Description**: Add comprehensive JSDoc comments to interface and methods
  - **Documentation**:
    - Interface description with purpose
    - Each method with @param, @returns, @throws tags
    - Examples of usage for each method
    - Error scenarios documented
  - **Expected**: All public methods have complete JSDoc
  - **Time**: 20 min

---

## Phase 4: UserRepository Tests

**Goal**: Comprehensive unit tests with mocked DocumentClient, >90% coverage.

**Dependencies**: T008 must complete (repository file must exist). Can run in parallel with T009-T013.

- [ ] **T014** [P] Create userRepository.test.ts with DocumentClient mocks in `src/data/ddb/userRepository.test.ts`

  - **File**: `src/data/ddb/userRepository.test.ts`
  - **Description**: Set up test file with vitest and mock DocumentClient
  - **Setup**:

    ```typescript
    import { vi } from 'vitest';
    import { docClient } from './client';

    vi.mock('./client', () => ({
      docClient: { send: vi.fn() },
    }));
    ```

  - **Environment**: Set USERS_TABLE_NAME='UsersTable-Test'
  - **Expected**: Test file runs, mocks configured
  - **Time**: 15 min

- [ ] **T015** [P] Add getById() test cases in `src/data/ddb/userRepository.test.ts`

  - **File**: `src/data/ddb/userRepository.test.ts`
  - **Description**: Test all getById() scenarios
  - **Test Cases**:
    - Returns User object when found (mock returns { Item: mockUser })
    - Returns null when not found (mock returns {})
    - Throws error when DynamoDB fails (mock throws error)
    - Calls docClient.send with correct GetCommand parameters
  - **Expected**: All 4 test cases pass
  - **Time**: 25 min

- [ ] **T016** [P] Add create() test cases in `src/data/ddb/userRepository.test.ts`

  - **File**: `src/data/ddb/userRepository.test.ts`
  - **Description**: Test all create() scenarios
  - **Test Cases**:
    - Creates user successfully (mock resolves)
    - Throws when user already exists (mock throws ConditionalCheckFailedException)
    - Throws error when DynamoDB fails (mock throws generic error)
    - Generates createdAt and updatedAt timestamps
    - Defaults status to 'active' if not provided
    - Calls docClient.send with correct PutCommand and ConditionExpression
  - **Expected**: All 6 test cases pass
  - **Time**: 30 min

- [ ] **T017** [P] Add updateLastLogin() test cases in `src/data/ddb/userRepository.test.ts`

  - **File**: `src/data/ddb/userRepository.test.ts`
  - **Description**: Test all updateLastLogin() scenarios
  - **Test Cases**:
    - Updates timestamps successfully (mock resolves)
    - Throws when user not found (mock throws ConditionalCheckFailedException)
    - Throws error when DynamoDB fails (mock throws generic error)
    - Calls docClient.send with correct UpdateCommand parameters
    - Updates both lastLoginAt and updatedAt fields
  - **Expected**: All 5 test cases pass
  - **Time**: 25 min

- [ ] **T018** [P] Add exists() test cases in `src/data/ddb/userRepository.test.ts`
  - **File**: `src/data/ddb/userRepository.test.ts`
  - **Description**: Test all exists() scenarios
  - **Test Cases**:
    - Returns true when user exists (mock returns { Item: { id: '123' } })
    - Returns false when user not found (mock returns {})
    - Throws error when DynamoDB fails (mock throws error)
    - Uses ProjectionExpression to minimize data transfer
  - **Expected**: All 4 test cases pass
  - **Time**: 20 min

---

## Phase 5: Validation & Documentation

**Goal**: Verify implementation meets all requirements, achieve >90% coverage.

**Dependencies**: All implementation and test tasks (T001-T018) must complete

- [ ] **T019** Run vitest coverage report and verify >90% coverage

  - **Command**: `npm test -- --coverage user.ts userRepository.ts`
  - **Description**: Generate coverage report and validate against target
  - **Validation**:
    - Statement coverage >90% for src/models/user.ts
    - Statement coverage >90% for src/data/ddb/userRepository.ts
    - Branch coverage >90% for both files
    - Function coverage 100% for both files
  - **Action**: If coverage <90%, identify uncovered lines and add tests
  - **Expected**: Coverage reports show >90% for all metrics
  - **Time**: 20 min

- [ ] **T020** Run all contract tests and verify passing

  - **Command**: `npm test -- tests/contract/`
  - **Description**: Execute all contract tests (T001-T003)
  - **Validation**:
    - tests/contract/user.contract.test.ts passes
    - tests/contract/userProfile.contract.test.ts passes
    - tests/contract/userRepository.contract.test.ts passes
  - **Expected**: All contract tests pass (were failing initially, now pass)
  - **Time**: 10 min

- [ ] **T021** Execute quickstart validation steps

  - **File**: Follow `specs/feat-user-data-layer-model-repository/quickstart.md`
  - **Description**: Complete all validation steps from quickstart guide
  - **Steps**:
    1. Run unit tests: `npm test -- user.test.ts userRepository.test.ts`
    2. Check coverage: Verify >90%
    3. Validate User interface: Create test user object, verify compilation
    4. Test toUserProfile() conversion: Verify field exclusion
    5. Validate UserRepository: Test all 4 methods with mocks
  - **Expected**: All quickstart validation steps pass
  - **Time**: 15 min

- [ ] **T022** Update README.md with UserRepository usage example (if needed)

  - **File**: `README.md` (root)
  - **Description**: Add section documenting UserRepository usage
  - **Content**:
    - Brief description of data layer
    - UserRepository methods overview
    - Code example showing getById() and create() usage
    - Environment variable requirement (USERS_TABLE_NAME)
  - **Conditional**: Only if README has data layer section; skip if not applicable
  - **Expected**: README documents user data layer usage
  - **Time**: 15 min

- [ ] **T023** Final review - ensure all acceptance criteria met
  - **Description**: Review all acceptance criteria from spec.md
  - **Checklist**:
    - ✅ AC-001: getById() returns User or null
    - ✅ AC-002: create() persists user with timestamps
    - ✅ AC-003: updateLastLogin() updates timestamps
    - ✅ AC-004: exists() returns boolean
    - ✅ AC-005: toUserProfile() excludes internal fields
    - ✅ AC-006: Error handling logs and re-throws
  - **Validation**: All functional requirements (FR-001 to FR-013) implemented
  - **Expected**: All acceptance criteria satisfied
  - **Time**: 15 min

---

## Dependencies

### Critical Path

```
T001-T003 (Contract Tests - can fail)
    ↓
T004 (Enhance User interface)
    ↓
T005 (Add UserProfile interface)
    ↓
T006 (Implement toUserProfile method)
    ↓
T007 (Update user.test.ts)
    ↓
T008 (Create UserRepository skeleton)
    ↓
T009-T012 (Implement repository methods) [Sequential]
    ↓
T013 (Add JSDoc)
    ↓
T014-T018 (Repository tests) [Can be parallel with T009-T013]
    ↓
T019-T023 (Validation & documentation)
```

### Dependency Details

**Phase 1 (T001-T003)**:

- No dependencies, can all run in parallel [P]
- Should be written first (TDD), will fail initially

**Phase 2 (T004-T007)**:

- T004 blocks T005, T006, T007 (interface must exist first)
- T005 and T006 can run after T004
- T007 requires T004, T005, T006 complete (tests the implementation)

**Phase 3 (T008-T013)**:

- T008 blocks T009-T012 (interface skeleton required)
- T009-T012 should be sequential (same file, method interdependencies)
- T013 requires T009-T012 complete (documents all methods)

**Phase 4 (T014-T018)**:

- T014 depends on T008 (repository file must exist)
- T015-T018 can run in parallel [P] after T014 (independent test cases)
- Ideal: Write tests (T014-T018) while implementing methods (T009-T012)

**Phase 5 (T019-T023)**:

- All require T001-T018 complete
- T019-T021 can run in parallel
- T022 independent (documentation)
- T023 must be last (final review)

---

## Parallel Execution Examples

### Parallel Group 1: Contract Tests (Start of project)

```bash
# Can run simultaneously - different files
Task T001: "Create user.contract.test.ts"
Task T002: "Create userProfile.contract.test.ts"
Task T003: "Create userRepository.contract.test.ts"
```

### Parallel Group 2: Repository Tests (After T014)

```bash
# Can run simultaneously - independent test cases
Task T015: "Add getById() test cases"
Task T016: "Add create() test cases"
Task T017: "Add updateLastLogin() test cases"
Task T018: "Add exists() test cases"
```

### Parallel Group 3: Validation (After implementation)

```bash
# Can run simultaneously - independent validation
Task T019: "Run coverage report"
Task T020: "Run contract tests"
Task T021: "Execute quickstart validation"
```

---

## Execution Notes

### TDD Approach

1. **Write Tests First** (T001-T003): Create contract tests that fail
2. **Implement Minimal Code** (T004-T013): Make tests pass
3. **Add Unit Tests** (T014-T018): Comprehensive coverage
4. **Validate** (T019-T023): Verify quality and completeness

### Commit Strategy

- Commit after each task completion
- Use conventional commit format: `feat: [task description]`
- Example: `feat: add User interface enhancements with new fields`

### Environment Setup

- Set `USERS_TABLE_NAME=UsersTable` in test environment
- Mock DocumentClient for all repository tests
- Use `dayjs` for timestamp generation (already in dependencies)

### Performance Targets

- All tests should run in <2 seconds
- Repository methods: <100ms (read), <200ms (write) at p95
- Coverage generation: <10 seconds

---

## Validation Checklist

**Before marking feature complete**:

- [ ] All 23 tasks completed and checked off
- [ ] All contract tests pass (T001-T003)
- [ ] User model enhanced with 6 new fields (T004-T006)
- [ ] UserProfile interface excludes internal fields (T005)
- [ ] toUserProfile() method implemented (T006)
- [ ] UserRepository has 4 methods implemented (T008-T012)
- [ ] All repository methods have JSDoc (T013)
- [ ] All unit tests pass (T007, T014-T018)
- [ ] Test coverage >90% for user.ts and userRepository.ts (T019)
- [ ] Quickstart validation passes (T021)
- [ ] All acceptance criteria met (T023)

---

## Task Summary

| Phase                   | Tasks        | Parallel   | Time      |
| ----------------------- | ------------ | ---------- | --------- |
| Phase 1: Contract Tests | T001-T003    | 3 [P]      | 1h 20m    |
| Phase 2: User Model     | T004-T007    | 0          | 1h 10m    |
| Phase 3: Repository     | T008-T013    | 0          | 2h 25m    |
| Phase 4: Repo Tests     | T014-T018    | 5 [P]      | 1h 55m    |
| Phase 5: Validation     | T019-T023    | 3 [P]      | 1h 15m    |
| **Total**               | **23 tasks** | **11 [P]** | **8h 5m** |

**Estimated**: 6-8 hours with parallel execution, 8-10 hours sequential

---

## Next Steps

After completing all tasks:

1. **Run full test suite**: `npm test` in `src/` directory
2. **Verify coverage**: Check that >90% coverage achieved
3. **Integration ready**: Data layer ready for Phase 3 (API Layer - /users/me endpoint)
4. **Commit**: `feat: implement user data layer with model and repository`
5. **Push branch**: `git push origin feat-user-data-layer-model-repository`

---

_Tasks generated: 2025-01-19_  
_Based on plan.md, research.md, data-model.md, and contracts/_
