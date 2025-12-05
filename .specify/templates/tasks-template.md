<!--
Copyright (c) Github Speckit
MIT License
-->

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[feature-name]/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)

```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume single project - adjust based on plan.md structure

## Phase 3.1: Setup

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Initialize [language] project with [framework] dependencies
- [ ] T003 [P] Configure linting and formatting tools

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

- [ ] T004 [P] Contract test POST /api/users in tests/contract/test_users_post.py
- [ ] T005 [P] Contract test GET /api/users/{id} in tests/contract/test_users_get.py
- [ ] T006 [P] Integration test user registration in tests/integration/test_registration.py
- [ ] T007 [P] Integration test auth flow in tests/integration/test_auth.py

## Phase 3.3: Core Implementation (ONLY after tests are failing)

### Feature Structure Requirements

**For each feature domain, implement in this order:**

```
src/features/{domain}/
├── {domain}.types.ts           # Step 1: TypeScript types
├── {domain}.service.ts         # Step 2: Business logic layer
├── {domain}.openapi.ts         # Step 3: OpenAPI fragment (IF new/modified endpoints)
├── validators.ts               # Step 4: Input validation (write ops only)
└── {domain}.controller.ts      # Step 5: HTTP request/response handling
```

**OpenAPI Fragment Decision:**

- ✅ **Create {domain}.openapi.ts** if feature adds/modifies HTTP endpoints
- ❌ **Skip {domain}.openapi.ts** if feature is internal refactoring (no API changes)

### Implementation Tasks (Example for Users feature)

- [ ] T008 [P] User types in src/features/users/users.types.ts
  - Define domain model types (User, NewUser, UserProfile, etc.)
  - Define list options and result types
  - Export all public types
- [ ] T009 [P] UserService business logic in src/features/users/users.service.ts
  - **MUST**: Transform repository entities to domain models
  - **MUST**: Implement business logic without HTTP concerns
  - **MUST**: Export functions: getUserById, createUser, updateUser, deleteUser, listUsers
  - **WON'T**: Reference HTTP requests, responses, or status codes
  - **WON'T**: Handle route parsing or middleware
- [ ] T010 [P] Input validators in src/features/users/validators.ts (for POST/PUT/PATCH only)
  - **MUST**: Define request body types (CreateUserBody, UpdateUserBody)
  - **MUST**: Create AJV schemas with security patterns (maxLength, no script tags)
  - **MUST**: Export compiled validation functions
  - **MUST**: Export formatValidationErrors helper
  - **SKIP**: If feature only has GET/DELETE endpoints (no request body)
- [ ] T010B [P] OpenAPI fragment in src/features/users/users.openapi.ts (ONLY IF new/modified endpoints)
  - **INCLUDE WHEN**: Feature adds new endpoints OR modifies existing endpoint contracts
  - **SKIP WHEN**: Internal refactoring, service changes, repository updates without API impact
  - **MUST**: Export `usersOpenApiFragment` with paths and components objects
  - **MUST**: Define all new/modified endpoints under `paths` object
  - **MUST**: Include request/response schemas in `components.schemas`
  - **MUST**: Add `security: [{ bearerAuth: [] }]` for JWT-protected endpoints
  - **MUST**: Provide response examples for 200/400/401/404/500 status codes
  - **MUST**: Update src/docs/openapi.ts to import and merge this fragment
  - Define endpoint structure:
    - Path: `/api/v1/{domain}/{resource}`
    - Methods: get, post, put, patch, delete as needed
    - Properties: summary, description, tags, operationId, security, requestBody, responses
  - Define schemas:
    - Request bodies (e.g., CreateUserRequest, UpdateUserRequest)
    - Response types (e.g., User, UserProfile, UserList)
    - Use OpenAPI 3.0 schema format (type, required, properties, format, examples)
  - Update merged document:
    ```typescript
    // src/docs/openapi.ts
    import { usersOpenApiFragment } from '../features/users/users.openapi';
    const merged = mergeDocs([..., usersOpenApiFragment]);
    ```
- [ ] T011 User controller in src/features/users/users.controller.ts
  - **MUST**: Import service and validators
  - **MUST**: Use `throw AppError.*` for all error conditions
  - **MUST**: Return `buildResponse()` with domain/method wrapper for success
  - **WON'T**: Return `buildResponse(4xx/5xx)` - use AppError instead
  - **WON'T**: Contain business logic - call service layer
  - Implement operations:
    - createUserOp: Validate body → Service → 201 + Location header
    - getUserOp: Validate ID → Service → 200 or throw notFound
    - listUsersOp: Parse query → Service → 200 with pagination
    - updateUserOp: Validate ID + body → Service → 200 or throw notFound
    - deleteUserOp: Validate ID → Service → 204 or throw notFound
  - Implement router: handleUsers(req) routes to specific operations

### Error Handling Standard (MUST FOLLOW)

**Controller pattern:**

```typescript
// ✅ CORRECT: Use throw AppError.*
export async function createUserOp(req: AppRequest) {
  const payload = (req.body ?? {}) as unknown;

  // Validation
  if (!validateCreateUser(payload)) {
    throw AppError.badRequest(
      'Invalid body',
      formatValidationErrors(validateCreateUser.errors)
    );
  }

  // Business logic via service
  const data = payload as CreateUserBody;
  const user = await usersService.createUser(data);

  // Success response
  return buildResponse(
    201,
    {
      domain: 'users',
      method: req.method,
      user,
    },
    {
      Location: `${req.basePath}/users/${user.id}`,
    }
  );
}

// ❌ INCORRECT: Don't manually return error responses
export async function createUserOp(req: AppRequest) {
  if (!req.body) {
    return buildResponse(400, { error: 'Missing body' }); // Don't do this!
  }
  // ...
}
```

### Implementation Order Rules

1. **Types first**: Define all TypeScript types before implementation
2. **Service layer before controller**: Business logic independent of HTTP
3. **Validators before controller** (write ops): Controllers need validators imported
4. **Controller last**: Orchestrates services and validators
5. **Error handling**: Always `throw AppError.*`, never `return buildResponse(4xx/5xx)`

## Phase 3.4: Integration

- [ ] T015 Wire [FEATURE] handler to main registry:
  1. Add [featureHandler] import to src/features/index.ts
  2. Add [feature]: [featureHandler] to handlerRegistry object
  3. Remove any temporary handlers from router.ts (if applicable)
- [ ] T016 Connect UserService to DB
- [ ] T017 Auth middleware
- [ ] T018 Request/response logging
- [ ] T019 CORS and security headers

## Phase 3.5: Polish

- [ ] T020 [P] Unit tests for validation in tests/unit/test_validation.py
- [ ] T021 Performance tests (<200ms)
- [ ] T022 [P] Update docs/api.md
- [ ] T023 Remove duplication
- [ ] T024 Run manual-testing.md

## Dependencies

- Tests (T004-T007) before implementation (T008-T014)
- T008 blocks T009, T016
- T015 (handler registry wiring) after T008-T014 (core implementation)
- T017 blocks T019
- Implementation before polish (T020-T024)

## Parallel Example

```
# Launch T004-T007 together:
Task: "Contract test POST /api/users in tests/contract/test_users_post.py"
Task: "Contract test GET /api/users/{id} in tests/contract/test_users_get.py"
Task: "Integration test registration in tests/integration/test_registration.py"
Task: "Integration test auth in tests/integration/test_auth.py"
```

## Notes

- [P] tasks = different files, no dependencies
- Verify tests fail before implementing
- Commit after each task
- Avoid: vague tasks, same file conflicts

## Task Generation Rules

_Applied during main() execution_

1. **From Contracts**:
   - Each contract file → contract test task [P]
   - Each endpoint → implementation task
2. **From Data Model**:
   - Each entity → model creation task [P]
   - Relationships → service layer tasks
3. **From User Stories**:

   - Each story → integration test [P]
   - Quickstart scenarios → validation tasks

4. **Ordering**:
   - Setup → Tests → Models → Services → Endpoints → Polish
   - Dependencies block parallel execution

## Validation Checklist

_GATE: Checked by main() before returning_

- [ ] All contracts have corresponding tests
- [ ] All entities have model tasks
- [ ] All tests come before implementation
- [ ] Parallel tasks truly independent
- [ ] Each task specifies exact file path
- [ ] No task modifies same file as another [P] task
