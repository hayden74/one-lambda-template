<!--
Copyright (c) Github Speckit
MIT License
-->

# Tasks: GET /users/me Endpoint

**Input**: Design documents from `specs/feat-users-me-endpoint/`  
**Prerequisites**: plan.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Feature**: feat-users-me-endpoint  
**Branch**: `feat/users-me-endpoint`  
**Tech Stack**: TypeScript 5.x, Node.js 22.x, Vitest, DynamoDB Toolbox  
**Pattern**: TDD (Test-Driven Development)

---

## Execution Flow

```
1. Phase 3.1: Contract Tests (T001-T002) [P] - Define API shape
2. Phase 3.2: Unit Tests First (T003-T012) - Red phase (failing tests)
3. Phase 3.3: Controller Implementation (T013-T019) - Green phase (make tests pass)
4. Phase 3.4: Integration (T020-T022) - Wire to router
5. Phase 3.5: Integration Tests (T023-T026) - E2E validation
6. Phase 3.6: Documentation (T027-T029) - OpenAPI and ARCHITECTURE
```

**CRITICAL TDD Rule**: All tests (Phase 3.1-3.2) MUST be written and MUST FAIL before implementation (Phase 3.3)

---

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **Paths**: All paths relative to repository root `c:\Users\2020175\source\repos\cogira-backend\`
- **Checkboxes**: Use `- [ ]` for incomplete, `- [x]` for complete

---

## Phase 3.1: Contract Tests (Define API Shape)

**Purpose**: Define TypeScript contracts and validate response schemas  
**Time Estimate**: ~2 hours

- [x] **T001** [P] Create contract test for users controller in `tests/contract/users.controller.contract.test.ts`

  - Import contract types from `specs/feat-users-me-endpoint/contracts/users.controller.contract.ts`
  - Test UsersHandler type signature
  - Test GetMeHandler type signature
  - Validate USERS_ROUTES structure
  - Validate STATUS_CODES constants
  - Verify TEST_SCENARIOS match expected inputs/outputs
  - Assert PERFORMANCE_REQUIREMENTS are defined
  - Assert SECURITY_REQUIREMENTS are defined
  - **Expected**: All type checks pass (TypeScript compilation succeeds)

- [x] **T002** [P] Create contract test for UserProfile response in `tests/contract/userProfile.response.contract.test.ts`
  - Import contract types from `specs/feat-users-me-endpoint/contracts/userProfile.response.contract.ts`
  - Test UserProfile interface fields (id, email, name, emailVerified, createdAt, updatedAt, lastLoginAt)
  - Test GetMeSuccessResponse structure (statusCode 200, headers, body)
  - Test ErrorResponse structure (statusCode 401/403/404/500, headers, body)
  - Validate RESPONSE_EXAMPLES match types
  - Validate FIELD_VALIDATION rules
  - Assert EXCLUDED_FIELDS (status, userPoolId) are not in UserProfile
  - Test TEST_ASSERTIONS.validateSuccessResponse function
  - Test TEST_ASSERTIONS.validateErrorResponse function
  - Test TEST_ASSERTIONS.validateNoSensitiveFields function
  - **Expected**: All type checks and validations pass

---

## Phase 3.2: Unit Tests First (Red Phase - Failing Tests)

**Purpose**: Write failing tests before implementation (TDD)  
**Time Estimate**: ~3 hours  
**CRITICAL**: These tests MUST FAIL initially (no implementation exists yet)

- [x] **T003** Create unit test structure in `src/features/users/users.controller.test.ts`

  - Import dependencies: Vitest (describe, it, expect, vi, beforeEach, afterEach)
  - Import types: AppRequest, APIGatewayProxyStructuredResultV2
  - Mock `../../data/usersRepo` (getById, update)
  - Mock `../../models/user` (UserModel)
  - Mock `../../lib/logger` (logger.info, logger.warn, logger.error)
  - Mock `../../lib/http` (buildResponse)
  - Set up test fixtures: mockUser, mockUserProfile, mockRequest
  - Create describe block: 'Users Controller'
  - Create nested describe blocks for each scenario
  - **Expected**: Test file compiles, imports fail (no controller exists yet)

- [x] **T004** Test route handling in `src/features/users/users.controller.test.ts`

  - Test: 'handleUsers routes GET /me to handleGetMe'
    - Mock request: path='/api/v1/users/me', method='GET', user.sub='test-123'
    - Call handleUsers(request)
    - Expect response statusCode 200 (when implemented)
  - Test: 'handleUsers returns 404 for unknown route'
    - Mock request: path='/api/v1/users/unknown', method='GET'
    - Call handleUsers(request)
    - Expect response statusCode 404
    - Expect error: 'Endpoint not found: GET /api/v1/users/unknown'
  - **Expected**: Tests FAIL (handleUsers doesn't exist)

- [x] **T005** Test authentication check (401) in `src/features/users/users.controller.test.ts`

  - Test: 'returns 401 when request.user is undefined'
    - Mock request: path='/api/v1/users/me', method='GET', user=undefined
    - Call handleGetMe(request)
    - Expect response statusCode 401
    - Expect error: 'Unauthorized'
    - Expect logger.warn called with 'Unauthenticated request to /me'
  - Test: 'returns 401 when request.user.sub is missing'
    - Mock request: user={} (no sub field)
    - Expect response statusCode 401
  - **Expected**: Tests FAIL (handleGetMe doesn't exist)

- [x] **T006** Test user not found (404) in `src/features/users/users.controller.test.ts`

  - Test: 'returns 404 when user not found in DynamoDB'
    - Mock usersRepo.getById to return null
    - Mock request: user.sub='non-existent-user'
    - Call handleGetMe(request)
    - Expect response statusCode 404
    - Expect error: 'User not found'
    - Expect logger.info called with 'User not found'
    - Verify usersRepo.getById called with 'non-existent-user'
  - **Expected**: Tests FAIL (no implementation)

- [x] **T007** Test inactive account (403) in `src/features/users/users.controller.test.ts`

  - Test: 'returns 403 when user status is inactive'
    - Mock usersRepo.getById to return user with status='inactive'
    - Mock request: user.sub='inactive-user-id'
    - Call handleGetMe(request)
    - Expect response statusCode 403
    - Expect error: 'Account inactive'
    - Expect logger.info called with 'Inactive user attempted access'
    - Verify no profile returned in response
  - **Expected**: Tests FAIL (no status check implemented)

- [x] **T008** Test success path (200) in `src/features/users/users.controller.test.ts`

  - Test: 'returns 200 with UserProfile on success'
    - Mock usersRepo.getById to return active user
    - Mock UserModel.toUserProfile to return mockUserProfile
    - Mock request: user.sub='valid-user-id'
    - Call handleGetMe(request)
    - Expect response statusCode 200
    - Expect body matches UserProfile schema
    - Expect body includes: id, email, name, emailVerified, createdAt, updatedAt
    - Expect body does NOT include: status, userPoolId (sensitive fields)
    - Expect logger.info called with 'User profile fetched successfully'
  - **Expected**: Tests FAIL (no success implementation)

- [x] **T009** Test lastLoginAt update (fire-and-forget) in `src/features/users/users.controller.test.ts`

  - Test: 'updates lastLoginAt asynchronously after response'
    - Mock usersRepo.getById to return user
    - Mock usersRepo.update to resolve successfully
    - Call handleGetMe(request)
    - Expect response returned immediately (not awaiting update)
    - Wait for async update (setTimeout or flush promises)
    - Verify usersRepo.update called with userId and { lastLoginAt, updatedAt }
    - Verify lastLoginAt is ISO 8601 timestamp
  - **Expected**: Tests FAIL (no async update implemented)

- [x] **T010** Test update failure doesn't block response in `src/features/users/users.controller.test.ts`

  - Test: 'returns 200 even if lastLoginAt update fails'
    - Mock usersRepo.getById to return user
    - Mock usersRepo.update to reject with error
    - Call handleGetMe(request)
    - Expect response statusCode 200 (success despite update failure)
    - Expect body includes UserProfile
    - Expect logger.error called with 'Failed to update lastLoginAt'
    - Verify error details logged (error message, correlationId)
  - **Expected**: Tests FAIL (error handling not implemented)

- [x] **T011** Test DynamoDB errors (500) in `src/features/users/users.controller.test.ts`

  - Test: 'returns 500 on DynamoDB read error'
    - Mock usersRepo.getById to throw error ('ProvisionedThroughputExceededException')
    - Call handleGetMe(request)
    - Expect response statusCode 500
    - Expect error: 'Internal server error'
    - Expect logger.error called with 'Error fetching user profile'
    - Expect error stack logged
    - Verify no sensitive data in error response
  - Test: 'returns 500 on unexpected error'
    - Mock usersRepo.getById to throw generic Error
    - Expect same behavior as above
  - **Expected**: Tests FAIL (error handling not implemented)

- [x] **T012** Test error handling and logging in `src/features/users/users.controller.test.ts`
  - Test: 'logs correlation ID for all operations'
    - Mock request with correlationId='test-correlation-123'
    - Call handleGetMe for various scenarios (success, errors)
    - Verify all logger calls include correlationId
  - Test: 'logs user ID for authenticated requests'
    - Verify all logger calls include userId when available
  - Test: 'does not log sensitive data (tokens, passwords, userPoolId)'
    - Verify no sensitive data in any log statement
  - **Expected**: Tests FAIL (logging not implemented)

**GATE CHECK**: All tests T003-T012 must FAIL before proceeding to Phase 3.3

---

## Phase 3.3: Controller Implementation (Green Phase - Make Tests Pass)

**Purpose**: Implement controller logic to make all tests pass  
**Time Estimate**: ~4 hours  
**PREREQUISITE**: Phase 3.2 complete with failing tests

- [x] **T013** Create users controller file at `src/features/users/users.controller.ts`

  - Import dependencies: APIGatewayProxyStructuredResultV2, AppRequest
  - Import usersRepo from '../../data/usersRepo'
  - Import UserModel from '../../models/user'
  - Import logger from '../../lib/logger'
  - Import buildResponse from '../../lib/http'
  - Export handleUsers function (main domain handler)
  - Export handleGetMe function (GET /me handler)
  - Add JSDoc comments for both functions
  - **Expected**: File compiles, exports defined, T003 tests pass

- [x] **T014** Implement route handling in handleUsers function

  - Extract path and method from request
  - Log incoming request (path, method, correlationId)
  - Route GET /me to handleGetMe()
  - Return 404 for unrecognized routes with message: 'Endpoint not found: {method} {path}'
  - Wrap in try-catch for error handling
  - **Expected**: T004 tests pass (route handling works)

- [x] **T015** Implement JWT authentication check in handleGetMe

  - Check if request.user exists
  - Check if request.user.sub exists
  - If not authenticated: log warning, return 401 with error 'Unauthorized'
  - Extract userId from request.user.sub
  - **Expected**: T005 tests pass (401 for unauthenticated)

- [x] **T016** Implement user fetch from DynamoDB in handleGetMe

  - Call usersRepo.getById(userId)
  - If userRecord is null: log info, return 404 with error 'User not found'
  - **Expected**: T006 tests pass (404 when user not found)

- [x] **T017** Implement status validation in handleGetMe

  - Create UserModel instance from userRecord
  - Check if user.status === 'inactive'
  - If inactive: log info, return 403 with error 'Account inactive'
  - **Expected**: T007 tests pass (403 for inactive accounts)

- [x] **T018** Implement UserProfile response in handleGetMe

  - Call user.toUserProfile() to get public fields
  - Return 200 with profile as body
  - Log success: 'User profile fetched successfully'
  - Verify response excludes status and userPoolId (handled by toUserProfile)
  - **Expected**: T008 tests pass (200 with UserProfile)

- [x] **T019** Implement async lastLoginAt update in handleGetMe

  - Create updateLastLogin helper function (async)
    - Accept userId parameter
    - Get current ISO 8601 timestamp
    - Call usersRepo.update(userId, { lastLoginAt, updatedAt })
  - Fire updateLastLogin(userId) WITHOUT await (fire-and-forget)
  - Add .catch() to log update failures
    - Log error: 'Failed to update lastLoginAt' with userId, error message, correlationId
    - Do NOT throw (user already has profile)
  - Return profile response immediately (don't wait for update)
  - **Expected**: T009 and T010 tests pass (async update, failure doesn't block)

- [x] **T020** Implement error handling for DynamoDB errors in handleGetMe

  - Wrap entire handleGetMe logic in try-catch
  - Catch any errors from usersRepo operations
  - Log error with full details: 'Error fetching user profile', userId, error.message, error.stack, correlationId
  - Return 500 with safe error message: 'Internal server error'
  - Ensure no internal details exposed to client
  - **Expected**: T011 tests pass (500 for DynamoDB errors)

- [x] **T021** Implement comprehensive logging in handleGetMe
  - Add correlation ID to all log statements
  - Add user ID to all authenticated request logs
  - Log info for successful operations
  - Log warn for authentication failures
  - Log error for exceptions with stack traces
  - Verify no sensitive data logged (tokens, passwords, userPoolId, status details)
  - **Expected**: T012 tests pass (logging requirements met)

**GATE CHECK**: Run `npm test users.controller.test.ts` - ALL tests must pass with >90% coverage

---

## Phase 3.4: Integration (Wire to Router)

**Purpose**: Register users handler in feature registry  
**Time Estimate**: ~0.5 hours  
**PREREQUISITE**: Phase 3.3 complete with passing tests

- [x] **T022** Import handleUsers in `src/features/index.ts`

  - Add import statement: `import { handleUsers } from './users/users.controller';`
  - Maintain alphabetical order with existing imports
  - **Expected**: File compiles without errors

- [x] **T023** Add users handler to handlerRegistry in `src/features/index.ts`

  - Add to handlerRegistry object: `users: handleUsers,`
  - Place after 'auth' entry (alphabetical order)
  - Verify HandlerRegistry type accepts new entry
  - **Expected**: TypeScript compilation succeeds, router recognizes /api/v1/users/\* routes

- [x] **T024** Remove any temporary test wiring
  - Check `src/lib/router.ts` for any temporary handlers (should be none)
  - Verify no hardcoded routes for /users in router
  - Confirm domain-based routing works: 'users' domain → handleUsers
  - **Expected**: Clean integration, no temporary code

**GATE CHECK**: Test manually with curl or integration test - GET /api/v1/users/me should route correctly

---

## Phase 3.5: Integration Tests (End-to-End Validation)

**Purpose**: Test complete request flow from API Gateway to DynamoDB  
**Time Estimate**: ~3 hours  
**PREREQUISITE**: Phase 3.4 complete, handler registered

- [ ] **T025** [P] Create integration test file at `tests/integration/users.me.integration.test.ts`

  - Import dependencies: Vitest, supertest (or lambda-local)
  - Import handler from src/index
  - Set up test database (local DynamoDB or mocks)
  - Create test users in database
  - Generate valid JWT tokens for test users
  - Create helper functions: makeAuthenticatedRequest, createTestUser, cleanupTestData
  - **Expected**: Test file structure ready

- [ ] **T026** [P] Test full success flow in integration test

  - Test: 'Complete user journey: signup → login → GET /me'
    - Step 1: Sign up new user via POST /auth/signup
    - Step 2: Login to get JWT via POST /auth/login
    - Step 3: Call GET /users/me with JWT
    - Assert response 200 OK
    - Assert body matches UserProfile
    - Assert lastLoginAt is null (first access)
    - Step 4: Call GET /users/me again
    - Assert lastLoginAt is now set and recent
  - Test: 'GET /me with valid JWT returns user profile'
    - Create test user in DB
    - Generate JWT for user
    - Call GET /users/me
    - Assert 200 OK with correct profile data
  - **Expected**: Success path works end-to-end

- [ ] **T027** [P] Test error flows in integration test

  - Test: 'GET /me without JWT returns 401'
    - Call GET /users/me without Authorization header
    - Assert response 401 Unauthorized
    - Assert error message: 'Unauthorized'
  - Test: 'GET /me with invalid JWT returns 401'
    - Call GET /users/me with malformed token
    - Assert response 401 Unauthorized
  - Test: 'GET /me for inactive user returns 403'
    - Create test user with status='inactive'
    - Generate JWT for user
    - Call GET /users/me
    - Assert response 403 Forbidden
    - Assert error message: 'Account inactive'
  - Test: 'GET /me for non-existent user returns 404'
    - Generate JWT with fake user ID
    - Call GET /users/me
    - Assert response 404 Not Found
    - Assert error message: 'User not found'
  - **Expected**: All error scenarios handled correctly

- [ ] **T028** [P] Test lastLoginAt updates across requests in integration test
  - Test: 'lastLoginAt updates on each successful request'
    - Create test user
    - Make first GET /me request, capture lastLoginAt1
    - Wait 1 second
    - Make second GET /me request, capture lastLoginAt2
    - Assert lastLoginAt2 > lastLoginAt1
    - Assert difference is ~1 second
  - Test: 'lastLoginAt update failure does not affect response'
    - Mock usersRepo.update to fail
    - Make GET /me request
    - Assert response 200 OK (profile returned)
    - Assert error logged but response unaffected
  - **Expected**: Async update behavior verified

**GATE CHECK**: Run `npm run test:integration` - All integration tests must pass

---

## Phase 3.6: Documentation (OpenAPI and ARCHITECTURE)

**Purpose**: Update API documentation and architecture docs  
**Time Estimate**: ~1 hour  
**PREREQUISITE**: Phase 3.5 complete, feature fully working

- [ ] **T029** [P] Add GET /me endpoint to OpenAPI spec in `src/docs/openapi.ts`

  - Add path: '/api/v1/users/me'
  - Add GET operation with:
    - Summary: 'Get authenticated user profile'
    - Description: 'Fetches the profile of the currently authenticated user'
    - Security: bearerAuth (JWT required)
    - Responses:
      - 200: Success with UserProfile schema
      - 401: Unauthorized (no JWT or invalid)
      - 403: Forbidden (account inactive)
      - 404: Not Found (user doesn't exist)
      - 500: Internal Server Error
  - Add UserProfile schema to components.schemas
  - Reference OPENAPI_SCHEMA from contracts/userProfile.response.contract.ts
  - **Expected**: OpenAPI spec updated, /docs endpoint shows new route

- [ ] **T030** [P] Update ARCHITECTURE.md with users feature

  - Add 'Users Feature' section under 'Features'
  - Document:
    - Endpoint: GET /api/v1/users/me
    - Purpose: Fetch authenticated user profile
    - Authentication: JWT required
    - Data source: DynamoDB UsersTable via DynamoDB Toolbox
    - Key files: src/features/users/users.controller.ts
    - Integration: Registered in src/features/index.ts
  - Add to feature dependency graph:
    - Users → JWT Auth Middleware
    - Users → User Data Layer
  - **Expected**: Architecture documentation reflects new feature

- [ ] **T031** [P] Update quickstart validation notes in `specs/feat-users-me-endpoint/quickstart.md`
  - Add section: 'Post-Implementation Validation'
  - Document completed implementation:
    - All tests passing: unit tests (>90% coverage), contract tests, integration tests
    - Handler registered: src/features/index.ts updated
    - Documentation updated: OpenAPI spec, ARCHITECTURE.md
  - Add validation checklist:
    - [ ] Unit tests pass: `npm test users.controller.test.ts`
    - [ ] Integration tests pass: `npm run test:integration`
    - [ ] Manual testing per quickstart.md successful
    - [ ] OpenAPI docs show GET /me endpoint
    - [ ] Performance validated: p95 < 200ms
    - [ ] Security validated: No sensitive fields in response
  - **Expected**: Quickstart guide includes validation steps

**GATE CHECK**: Review documentation - All updates accurate and complete

---

## Dependencies

**Sequential Dependencies** (must complete in order):

1. **Phase 3.1 → Phase 3.2**: Contract tests before unit tests
2. **Phase 3.2 → Phase 3.3**: Failing tests before implementation (TDD)
3. **Phase 3.3 → Phase 3.4**: Implementation before integration
4. **Phase 3.4 → Phase 3.5**: Integration before E2E tests
5. **Phase 3.5 → Phase 3.6**: Working feature before documentation

**Detailed Task Dependencies**:

- T001, T002 → T003 (contracts define tests)
- T003-T012 → T013-T021 (tests before implementation)
- T013 → T014-T021 (file creation before logic)
- T015 → T016 → T017 → T018 (sequential logic flow)
- T021 → T022-T024 (controller complete before wiring)
- T024 → T025-T028 (wiring before integration tests)
- T028 → T029-T031 (working feature before docs)

**Blocking Relationships**:

- T013 blocks T014, T015, T016, T017, T018, T019, T020, T021
- T022 blocks T023, T024
- T024 blocks T025, T026, T027, T028

---

## Parallel Execution Opportunities

**Phase 3.1** (Contract Tests):

```bash
# T001 and T002 can run in parallel (different files)
Task: "Create contract test for users controller in tests/contract/users.controller.contract.test.ts"
Task: "Create contract test for UserProfile response in tests/contract/userProfile.response.contract.test.ts"
```

**Phase 3.2** (Unit Tests):

```bash
# T004-T012 can be written in parallel after T003 (different test blocks in same file)
# However, same file edits require coordination
Task: "Test route handling in src/features/users/users.controller.test.ts"
Task: "Test authentication check (401) in src/features/users/users.controller.test.ts"
Task: "Test user not found (404) in src/features/users/users.controller.test.ts"
# Note: Coordinate edits or work sequentially within same file
```

**Phase 3.5** (Integration Tests):

```bash
# T025-T028 can partially overlap (different test blocks)
Task: "Create integration test file at tests/integration/users.me.integration.test.ts"
Task: "Test full success flow in integration test"
Task: "Test error flows in integration test"
Task: "Test lastLoginAt updates across requests in integration test"
```

**Phase 3.6** (Documentation):

```bash
# T029-T031 can run in parallel (different files)
Task: "Add GET /me endpoint to OpenAPI spec in src/docs/openapi.ts"
Task: "Update ARCHITECTURE.md with users feature"
Task: "Update quickstart validation notes in specs/feat-users-me-endpoint/quickstart.md"
```

---

## Validation Checklist

**Pre-Implementation** (Phase 3.1-3.2):

- [x] All contracts defined (T001-T002)
- [x] All unit tests written (T003-T012)
- [x] All tests FAILING (no implementation exists)

**Post-Implementation** (Phase 3.3):

- [ ] All unit tests PASSING
- [ ] Test coverage >90%
- [ ] No TypeScript errors
- [ ] ESLint passes

**Post-Integration** (Phase 3.4-3.5):

- [ ] Handler registered in features/index.ts
- [ ] All integration tests passing
- [ ] Manual testing per quickstart.md successful

**Post-Documentation** (Phase 3.6):

- [ ] OpenAPI spec updated
- [ ] ARCHITECTURE.md updated
- [ ] Quickstart validation completed

**Quality Gates**:

- [ ] Performance: p95 latency < 200ms (test with load)
- [ ] Security: No sensitive fields (status, userPoolId) in response
- [ ] Error handling: All error scenarios return appropriate status codes
- [ ] Logging: All operations logged with correlation IDs
- [ ] Async update: lastLoginAt update doesn't block response

---

## Notes

**TDD Workflow**:

1. Write contract tests (define API shape)
2. Write unit tests (red phase - tests fail)
3. Implement controller (green phase - tests pass)
4. Refactor (improve code quality)
5. Integrate with router
6. Run E2E tests
7. Update documentation

**Commit Strategy**:

- Commit after each phase completion
- Use conventional commit messages: `feat: add GET /users/me endpoint`, `test: add users controller unit tests`, etc.
- Keep commits atomic and focused

**Common Pitfalls**:

- ❌ Implementing before tests (breaks TDD)
- ❌ Awaiting async update (blocks response)
- ❌ Exposing sensitive fields (status, userPoolId)
- ❌ Generic error messages (not informative)
- ❌ Missing correlation IDs in logs

**Performance Considerations**:

- Single DynamoDB read per request
- Async update doesn't block response
- Fire-and-forget pattern for lastLoginAt
- Target: <200ms p95 latency

**Security Considerations**:

- JWT required for all requests
- User can only access own profile (ID from JWT)
- Sensitive fields excluded from response
- Safe error messages (no internal details)

---

## Task Generation Rules Applied

**From Contracts** (specs/feat-users-me-endpoint/contracts/):

- ✅ users.controller.contract.ts → T001 contract test
- ✅ userProfile.response.contract.ts → T002 contract test

**From Data Model** (specs/feat-users-me-endpoint/data-model.md):

- ✅ UserProfile entity → T008 success path test
- ✅ Request flow diagrams → T004-T012 test scenarios
- ✅ Error scenarios → T006, T007, T011 error handling tests

**From Research** (specs/feat-users-me-endpoint/research.md):

- ✅ JWT integration decision → T005 authentication test
- ✅ DynamoDB Toolbox usage → T006 user fetch test
- ✅ Controller pattern → T013 file creation
- ✅ Async update strategy → T009, T010 fire-and-forget tests
- ✅ Error handling → T011 DynamoDB error test
- ✅ Response format → T008 UserProfile test

**From Quickstart** (specs/feat-users-me-endpoint/quickstart.md):

- ✅ Success path validation → T026 integration test
- ✅ Error path validation → T027 error flows test
- ✅ lastLoginAt verification → T028 update test
- ✅ Security testing → T008 sensitive fields check
- ✅ Performance testing → Quality gates section

**Ordering Strategy**:

- ✅ Setup → Tests → Implementation (TDD)
- ✅ Contracts → Unit tests → Controller → Integration
- ✅ Dependencies respected (tests before implementation)

---

## Estimated Effort

**Total Tasks**: 31 tasks  
**Total Time**: ~15.5 hours

**Breakdown by Phase**:

- Phase 3.1 (Contract Tests): 2 tasks, ~2 hours
- Phase 3.2 (Unit Tests): 10 tasks, ~3 hours
- Phase 3.3 (Implementation): 9 tasks, ~4 hours
- Phase 3.4 (Integration): 3 tasks, ~0.5 hours
- Phase 3.5 (E2E Tests): 4 tasks, ~3 hours
- Phase 3.6 (Documentation): 3 tasks, ~1 hour

**Parallel Opportunities**: ~6 hours can be parallelized (T001-T002, T029-T031)  
**Optimized Time**: ~12-13 hours with parallelization

---

_Tasks generated: 2025-11-19_  
_Based on: spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md_  
_Ready for execution following TDD approach_
