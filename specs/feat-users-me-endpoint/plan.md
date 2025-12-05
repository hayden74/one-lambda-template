<!--
Copyright (c) Github Speckit
MIT License
-->

# Implementation Plan: GET /users/me Endpoint

**Branch**: `feat/users-me-endpoint` | **Date**: 2025-11-19 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `c:\Users\2020175\source\repos\cogira-backend\specs\feat-users-me-endpoint\spec.md`

## Execution Flow (/plan command scope)

```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code or `AGENTS.md` for opencode).
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:

- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary

This feature implements a GET /api/v1/users/me endpoint that returns the authenticated user's profile information. The endpoint validates JWT authentication, fetches the user record from DynamoDB using the Cognito sub from the token, checks account status, updates the last login timestamp asynchronously, and returns only public profile fields. The implementation follows the existing controller pattern used in the auth feature and integrates with the already-implemented JWT authentication middleware and DynamoDB Toolbox-based user data layer.

## Technical Context

**Language/Version**: TypeScript 5.x with Node.js 22.x (AWS Lambda runtime)  
**Primary Dependencies**:

- JWT Auth Middleware (feat-cognito-jwt-auth-middleware - already implemented)
- User Data Layer with DynamoDB Toolbox (feat-user-data-layer-model-repository - already implemented)
- Existing router and HTTP utilities (`src/lib/router.ts`, `src/lib/http.ts`)
- Logger with correlation IDs (`src/lib/logger.ts`)

**Storage**: AWS DynamoDB (UsersTable accessed via DynamoDB Toolbox)  
**Testing**: Vitest with mock-based unit tests, >90% coverage target  
**Target Platform**: AWS Lambda (Node.js 22.x runtime)  
**Project Type**: single (serverless backend, existing at `src/`)  
**Performance Goals**:

- <200ms p95 latency for successful profile retrieval
- lastLoginAt update must not block response (fire-and-forget pattern)
- Single DynamoDB read operation for profile fetch

**Constraints**:

- Must use existing JWT authentication middleware
- Must integrate with DynamoDB Toolbox-based usersRepo
- Must follow existing controller pattern from auth feature
- Must return UserProfile interface (excludes status, userPoolId)
- lastLoginAt update failures must not affect response

**Scale/Scope**:

- Single endpoint: GET /api/v1/users/me
- 1 controller file with route handler
- 1 test file with comprehensive coverage
- Integration with 3 existing systems (JWT auth, router, data layer)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Initial Check (Pre-Research)

**Git Workflow Standards**:

- [x] Branch follows naming convention: `feat/users-me-endpoint` ✓
- [x] Branch created from up-to-date develop branch ✓
- [x] Commit messages will follow `[TYPE]: [DESCRIPTION]` format

**Code Organization**:

- [x] Files will be placed in existing structure (`src/features/users/`)
- [x] No new projects or directories needed (using existing)
- [x] Follows controller pattern (aligns with existing architecture)

**Testing Standards**:

- [x] Target >90% coverage (exceeds minimum 85%)
- [x] Unit tests with mocked dependencies
- [x] Test files co-located with source (`.test.ts` suffix)

**Simplicity Check**:

- [x] Controller pattern justified (matches existing auth controller pattern)
- [x] No over-engineering (single endpoint, clear responsibilities)
- [x] Reusing existing JWT middleware, router, data layer

**Dependencies Check**:

- [x] JWT Auth Middleware: ✅ Already implemented (feat-cognito-jwt-auth-middleware)
- [x] User Data Layer: ✅ Already implemented with DynamoDB Toolbox
- [x] Router: ✅ Existing system supports feature registration
- [x] UserProfile interface: ✅ Available in src/models/user.ts

### Post-Design Check (After Phase 1)

- [x] Controller follows existing auth.controller.ts pattern ✓
- [x] No unnecessary abstractions introduced ✓
- [x] Error handling follows existing patterns in codebase ✓
- [x] Integration points clearly defined (research.md, data-model.md, contracts/) ✓

**No Violations Detected** - All checks passing, ready for implementation

## Project Structure

### Documentation (this feature)

```
specs/[feature]/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)

```
# Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure]
```

**Structure Decision**: [DEFAULT to Option 1 unless Technical Context indicates web/mobile app]

## Phase 0: Outline & Research

1. **Extract unknowns from Technical Context** above:

   - For each NEEDS CLARIFICATION → research task
   - For each dependency → best practices task
   - For each integration → patterns task

2. **Generate and dispatch research agents**:

   ```
   For each unknown in Technical Context:
     Task: "Research {unknown} for {feature context}"
   For each technology choice:
     Task: "Find best practices for {tech} in {domain}"
   ```

3. **Consolidate findings** in `research.md` using format:
   - Decision: [what was chosen]
   - Rationale: [why chosen]
   - Alternatives considered: [what else evaluated]

**Output**: research.md with all NEEDS CLARIFICATION resolved

## Phase 1: Design & Contracts

_Prerequisites: research.md complete_

1. **Extract entities from feature spec** → `data-model.md`:

   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:

   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`

3. **Generate contract tests** from contracts:

   - One test file per endpoint
   - Assert request/response schemas
   - Tests must fail (no implementation yet)

4. **Extract test scenarios** from user stories:

   - Each story → integration test scenario
   - Quickstart test = story validation steps

5. **Update agent file incrementally** (O(1) operation):
   - Run `.specify/scripts/bash/update-agent-context.sh copilot` for your AI assistant
   - If exists: Add only NEW tech from current plan
   - Preserve manual additions between markers
   - Update recent changes (keep last 3)
   - Keep under 150 lines for token efficiency
   - Output to repository root

**Output**: data-model.md, /contracts/\*, failing tests, quickstart.md, agent-specific file

## Phase 2: Task Planning Approach

_This section describes what the /tasks command will do - DO NOT execute during /plan_

**Task Generation Strategy**:

- Load `.specify/templates/tasks-template.md` as base
- Generate tasks from Phase 1 design docs (contracts, data model, quickstart)
- Each contract → contract test task [P]
- Each entity → model creation task [P]
- Each user story → integration test task
- Implementation tasks to make tests pass

**Ordering Strategy**:

- TDD order: Tests before implementation
- Dependency order: Models before services before UI
- Mark [P] for parallel execution (independent files)

**Estimated Output**: 25-30 numbered, ordered tasks in tasks.md

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

### Task Generation Strategy (Phase 2)

**Approach**: Test-Driven Development (TDD) with domain-based ordering

**Task Categories**:

1. **Contracts** (Phase 3.1): Contract test setup

   - T001: Create users.controller.contract.test.ts (validates GET /me response)
   - T002: Create userProfile.response.contract.test.ts (validates UserProfile schema)
   - Estimated: 2 tasks, ~2 hours

2. **Controller Implementation** (Phase 3.2): Handler logic

   - T003: Create src/features/users/users.controller.ts (handleUsers + handleGetMe)
   - T004: Implement JWT authentication check (401 handling)
   - T005: Implement DynamoDB user fetch (404 handling)
   - T006: Implement status validation (403 handling)
   - T007: Implement UserProfile response (200 handling)
   - T008: Implement async lastLoginAt update (fire-and-forget)
   - T009: Implement error handling (500 handling)
   - Estimated: 7 tasks, ~4 hours

3. **Unit Tests** (Phase 3.3): Controller test coverage

   - T010: Create users.controller.test.ts test structure
   - T011: Test route handling (GET /me routing)
   - T012: Test authentication scenarios (401)
   - T013: Test user not found (404)
   - T014: Test inactive account (403)
   - T015: Test success path (200)
   - T016: Test lastLoginAt update (fire-and-forget)
   - T017: Test update failure doesn't block response
   - T018: Test DynamoDB errors (500)
   - T019: Achieve >90% coverage
   - Estimated: 10 tasks, ~5 hours

4. **Integration** (Phase 3.4): Wire to router

   - T020: Import handleUsers in src/features/index.ts
   - T021: Add users: handleUsers to handlerRegistry
   - T022: Remove any temporary test wiring
   - Estimated: 3 tasks, ~0.5 hours

5. **Integration Tests** (Phase 3.5): End-to-end validation

   - T023: Create users.me.integration.test.ts
   - T024: Test full success flow (signup → login → /me)
   - T025: Test error flows (401, 403, 404)
   - T026: Test lastLoginAt updates across requests
   - Estimated: 4 tasks, ~3 hours

6. **Documentation** (Phase 3.6): OpenAPI and ARCHITECTURE
   - T027: Add GET /me endpoint to OpenAPI spec
   - T028: Update ARCHITECTURE.md with users feature
   - T029: Add quickstart.md validation notes
   - Estimated: 3 tasks, ~1 hour

**Total Estimated Tasks**: 29 tasks, ~15.5 hours

**Parallelization Opportunities**:

- T001-T002 can run in parallel (contract tests independent)
- T010-T019 can partially overlap with T003-T009 (TDD cycle)
- T023-T026 after T020-T022 complete (integration after wiring)

**Dependency Graph**:

```
contracts/ (T001-T002)
    ↓
controller (T003-T009) ←→ unit tests (T010-T019) [TDD cycle]
    ↓
integration (T020-T022)
    ↓
e2e tests (T023-T026)
    ↓
documentation (T027-T029)
```

**Testing Strategy**:

1. Write contract tests first (define API shape)
2. Write unit test skeletons (red phase)
3. Implement controller logic to pass tests (green phase)
4. Refactor for clarity and performance
5. Integrate with router
6. Run integration tests
7. Execute quickstart.md manually

**Quality Gates**:

- All unit tests pass (>90% coverage)
- All contract tests pass (TypeScript types enforced)
- All integration tests pass
- quickstart.md validation successful
- Performance: p95 < 200ms
- Security: No sensitive fields in response

## Phase 3+: Future Implementation

_These phases are beyond the scope of the /plan command_

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking

_Fill ONLY if Constitution Check has violations that must be justified_

| Violation                  | Why Needed         | Simpler Alternative Rejected Because |
| -------------------------- | ------------------ | ------------------------------------ |
| [e.g., 4th project]        | [current need]     | [why 3 projects insufficient]        |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient]  |

## Progress Tracking

_This checklist is updated during execution flow_

**Phase Status**:

- [x] Phase 0: Research complete (/plan command) ✅ research.md
- [x] Phase 1: Design complete (/plan command) ✅ data-model.md, contracts/, quickstart.md
- [x] Phase 2: Task planning approach described (/plan command) ✅ (see below)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:

- [x] Initial Constitution Check: PASS ✓
- [x] Post-Design Constitution Check: PASS ✓
- [x] All NEEDS CLARIFICATION resolved (spec is complete) ✓
- [x] Complexity deviations documented (none) ✓

## Dependencies

**Required Features** (Already Implemented):

1. **feat-cognito-jwt-auth-middleware** ✅

   - Provides JWT validation
   - Attaches user claims to request
   - Status: Production ready (93% quality)

2. **feat-user-data-layer-model-repository** ✅

   - Provides usersRepo with DynamoDB Toolbox
   - UserProfile interface defined
   - Status: Production ready (98% quality)

3. **Router System** ✅
   - src/lib/router.ts handles feature routing
   - HandlerRegistry pattern established

**External Dependencies**:

- AWS Cognito User Pool (user authentication)
- DynamoDB UsersTable (user data storage)
- API Gateway (HTTP request routing)

## Next Steps

1. Execute Phase 0: Research technical decisions (research.md)
2. Execute Phase 1: Create design artifacts (data-model.md, contracts/, quickstart.md)
3. Run `/tasks` command to generate tasks.md
4. Implement following TDD approach (contract tests → implementation → validation)

---

_Plan generated: 2025-11-19_  
_Based on spec.md and existing feature implementations_
