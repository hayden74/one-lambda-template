<!--
Copyright (c) Github Speckit
MIT License
-->

# Implementation Plan: User Data Layer with Model and Repository

**Branch**: `feat-user-data-layer-model-repository` | **Date**: 2025-01-19 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `C:\Users\2020175\source\repos\cogira-backend\specs\feat-user-data-layer-model-repository\spec.md`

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

This feature enhances the existing User model to support full user profile management by adding required fields (id, status, emailVerified, timestamps), creating a UserProfile interface for public API responses, and implementing a UserRepository pattern for DynamoDB CRUD operations. The repository will use the existing DocumentClient from `src/data/ddb/client.ts`, handle errors gracefully, and maintain >90% test coverage. This data layer will serve as the foundation for the `/users/me` endpoint and user management features.

## Technical Context

**Language/Version**: TypeScript 5.x with Node.js 22.x (AWS Lambda runtime)  
**Primary Dependencies**:

- `@aws-sdk/lib-dynamodb` v3.x (DocumentClient)
- `@aws-sdk/client-dynamodb` v3.x (base client)
- `vitest` v2.1.8 (testing framework)
- `dayjs` (timestamp generation, already in use)

**Storage**: AWS DynamoDB (UsersTable with EmailIndex GSI)  
**Testing**: Vitest with mock-based unit tests, >90% coverage target  
**Target Platform**: AWS Lambda (Node.js 22.x runtime)  
**Project Type**: single (serverless backend, existing at `src/`)  
**Performance Goals**:

- <100ms p95 latency for getById operations
- <200ms p95 latency for create/update operations
- Support eventual consistency for GSI queries

**Constraints**:

- Must use existing DocumentClient from `src/data/ddb/client.ts`
- Must reference USERS_TABLE_NAME environment variable
- Must maintain backward compatibility with existing User model usage
- Must follow existing error handling patterns

**Scale/Scope**:

- Support 10k+ concurrent users
- Handle 1000+ requests/second during peak
- 4 repository methods (getById, create, updateLastLogin, exists)
- 2 test files (user.test.ts, userRepository.test.ts)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Initial Check (Pre-Research)

**Git Workflow Standards**:

- [x] Branch follows naming convention: `feat/user-data-layer-model-repository` ✓
- [x] Branch created from up-to-date develop branch ✓
- [x] Commit messages will follow `[TYPE]: [DESCRIPTION]` format

**Code Organization**:

- [x] Files will be placed in existing structure (`src/models/`, `src/data/ddb/`)
- [x] No new projects or directories needed (using existing)
- [x] Follows repository pattern (aligns with existing architecture)

**Testing Standards**:

- [x] Target >90% coverage (exceeds minimum 85%)
- [x] Unit tests with mocked dependencies
- [x] Test files co-located with source (`.test.ts` suffix)

**Simplicity Check**:

- [x] Repository pattern justified (abstracts DynamoDB complexity, testability)
- [x] No over-engineering (4 focused methods, clear responsibilities)
- [x] Reusing existing DocumentClient (no new AWS clients)

### Post-Design Check (After Phase 1)

**Design Validation**:

- [x] Data model matches DynamoDB table schema from Phase 1
- [x] No unnecessary abstractions introduced
- [x] Error handling follows existing patterns in codebase
- [x] Contracts are minimal and focused (User, UserProfile, UserRepository)

**No Violations Detected** - Proceeding with implementation

## Project Structure

### Documentation (this feature)

```
specs/feat-user-data-layer-model-repository/
├── plan.md              # This file (/plan command output)
├── spec.md              # Feature specification (already exists)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
│   ├── user.contract.ts           # User model contract
│   ├── userProfile.contract.ts    # UserProfile interface contract
│   └── userRepository.contract.ts # Repository interface contract
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)

```
src/
├── models/
│   ├── user.ts          # EXISTING - Will be enhanced
│   └── user.test.ts     # EXISTING - Will be enhanced
├── data/
│   └── ddb/
│       ├── client.ts    # EXISTING - Will be reused
│       ├── client.test.ts # EXISTING
│       ├── userRepository.ts     # NEW - Phase 1
│       └── userRepository.test.ts # NEW - Phase 1
└── features/
    └── auth/            # EXISTING - May need updates in future phases

tests/
├── contract/
│   ├── user.contract.test.ts           # NEW - Phase 1
│   ├── userProfile.contract.test.ts    # NEW - Phase 1
│   └── userRepository.contract.test.ts # NEW - Phase 1
└── integration/
    └── (future integration tests for /users/me endpoint)
```

**Structure Decision**: DEFAULT (Option 1) - Single serverless backend project at `src/`

## Phase 0: Outline & Research

### Research Objectives

1. **DynamoDB DocumentClient v3 Patterns**

   - Current usage in codebase: `src/data/ddb/client.ts`
   - Best practices for error handling
   - Mock strategies for testing

2. **Repository Pattern Implementation**

   - Error handling strategies
   - Return types (null vs exceptions)
   - Integration with existing Logger

3. **Timestamp Generation**

   - Current approach in codebase (check for dayjs usage)
   - ISO 8601 format requirements
   - Timezone considerations (UTC)

4. **Testing Strategies**
   - Vitest mock patterns for DocumentClient
   - Coverage measurement approach
   - Test organization (unit vs contract)

### Research Findings

See [research.md](./research.md) for complete technical decisions and rationale.

**Key Decisions**:

1. **DynamoDB Error Handling**: Catch AWS SDK errors, log with context, re-throw as application errors
2. **Repository Return Types**: `getById()` returns `Promise<User | null>`, other methods return `Promise<void>` or `Promise<boolean>`
3. **Timestamp Management**: Use `dayjs().utc().toISOString()` for ISO 8601 UTC timestamps
4. **DocumentClient Mocking**: Mock the `send()` method with `vitest.fn()` for unit tests
5. **User Model Compatibility**: Extend existing User interface for backward compatibility
6. **Table Name Config**: Read `USERS_TABLE_NAME` from environment at repository construction, fail fast if missing

**Output**: ✓ research.md created with 6 technical decisions documented

## Phase 1: Design & Contracts

_Prerequisites: research.md complete ✓_

### Artifacts Generated

1. **Data Model** ([data-model.md](./data-model.md)) ✓

   - User entity with 9 fields (id, email, name, userPoolId, status, emailVerified, timestamps)
   - UserProfile interface (7 public fields, excludes status/userPoolId)
   - UserRepository interface (4 methods: getById, create, updateLastLogin, exists)
   - Validation rules and state transitions
   - DynamoDB table mapping
   - Access patterns and relationships

2. **Contracts** ([contracts/](./contracts/)) ✓

   - [user.contract.md](./contracts/user.contract.md) - User model type contract
   - [userProfile.contract.md](./contracts/userProfile.contract.md) - Public API interface contract
   - [userRepository.contract.md](./contracts/userRepository.contract.md) - Repository method contracts
   - Field specifications, type constraints, security guarantees
   - Error handling contracts and performance targets

3. **Quickstart Validation** ([quickstart.md](./quickstart.md)) ✓

   - 6-step validation procedure
   - Unit test execution (5 min)
   - Coverage verification (>90% target)
   - Integration validation (optional)
   - Troubleshooting guide
   - Success criteria checklist

4. **Test Scenarios** (Defined in data-model.md)
   - User model tests: field presence, toUserProfile() conversion, timestamp validation
   - Repository tests: getById (found/not found/error), create (success/duplicate/error), updateLastLogin, exists
   - Total estimated: 20+ test cases for >90% coverage

**Note**: Agent-specific file update skipped (existing context sufficient for this feature)

**Output**: ✓ data-model.md, ✓ 3 contract files, ✓ quickstart.md created

## Phase 2: Task Planning Approach

_This section describes what the /tasks command will do - DO NOT execute during /plan_

**Task Generation Strategy**:

The /tasks command will load `.specify/templates/tasks-template.md` and generate tasks based on Phase 1 design:

1. **Contract Test Tasks** (parallel execution possible):

   - T001: Create user.contract.test.ts [P]
   - T002: Create userProfile.contract.test.ts [P]
   - T003: Create userRepository.contract.test.ts [P]

2. **Model Enhancement Tasks** (sequential):

   - T004: Enhance User interface with new fields (id, status, emailVerified, timestamps)
   - T005: Add UserProfile interface definition
   - T006: Implement toUserProfile() method on User model
   - T007: Update user.test.ts with new test cases for enhanced fields

3. **Repository Implementation Tasks** (sequential after model):

   - T008: Create userRepository.ts skeleton with IUserRepository interface
   - T009: Implement getById() method with error handling
   - T010: Implement create() method with timestamp generation
   - T011: Implement updateLastLogin() method
   - T012: Implement exists() method
   - T013: Add JSDoc documentation to all repository methods

4. **Repository Test Tasks** (parallel with implementation):

   - T014: Create userRepository.test.ts with DocumentClient mocks [P]
   - T015: Add getById() test cases (found, not found, error) [P]
   - T016: Add create() test cases (success, duplicate, error) [P]
   - T017: Add updateLastLogin() test cases (success, not found, error) [P]
   - T018: Add exists() test cases (true, false, error) [P]

5. **Documentation & Validation Tasks**:
   - T019: Run vitest coverage report, verify >90% for user.ts and userRepository.ts
   - T020: Run all contract tests, verify passing
   - T021: Execute quickstart validation steps
   - T022: Update README.md with repository usage example (if needed)
   - T023: Final review - ensure all acceptance criteria met

**Ordering Strategy**:

- **Phase 1**: Contract tests first (TDD approach, can fail initially)
- **Phase 2**: Model enhancements before repository (dependency: repo uses User interface)
- **Phase 3**: Repository interface definition before method implementation
- **Phase 4**: Repository implementation with parallel test writing
- **Phase 5**: Validation and documentation

**Parallel Execution Markers [P]**:

- Contract test creation (T001-T003) - independent files
- Repository test creation (T014-T018) - can write while implementing repository

**Dependencies**:

- T004-T007 must complete before T008-T013 (model interface before repository implementation)
- T008 must complete before T009-T012 (interface skeleton before method bodies)
- T001-T003 should be written first per TDD, but can fail until implementation
- T014-T018 depend on T008 (repository file must exist to test)

**Estimated Output**:

- 23 numbered, ordered tasks in tasks.md
- Mix of parallel [P] and sequential tasks
- Clear acceptance criteria for each task
- Estimated 6-8 hours total implementation time (1-2 hours per developer session)

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation

_These phases are beyond the scope of the /plan command_

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking

_Fill ONLY if Constitution Check has violations that must be justified_

**No Violations Detected** - This section is empty

The implementation follows constitutional principles:

- Uses existing project structure (src/)
- Follows established patterns (repository pattern is justified)
- No unnecessary abstraction (4 focused methods)
- Maintains simplicity (reuses existing DocumentClient)
- Test coverage exceeds requirements (>90% vs 85% minimum)

**Repository Pattern Justification** (Pre-approved Pattern):

- **Need**: Abstract DynamoDB complexity, enable testability, separate data access from business logic
- **Alternative Considered**: Direct DynamoDB calls in controllers (rejected: poor separation of concerns, hard to test, repetitive code)
- **Constitutional Alignment**: Repository pattern is a standard architectural pattern, not over-engineering

---

## Progress Tracking

_This checklist is updated during execution flow_

**Phase Status**:

- [x] Phase 0: Research complete (/plan command) ✓
- [x] Phase 1: Design complete (/plan command) ✓
- [x] Phase 2: Task planning approach described (/plan command) ✓
- [ ] Phase 3: Tasks generated (/tasks command) - **NEXT STEP**
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:

- [x] Initial Constitution Check: PASS ✓
- [x] Post-Design Constitution Check: PASS ✓
- [x] All NEEDS CLARIFICATION resolved (none existed) ✓
- [x] Complexity deviations documented (none exist) ✓

**Execution Checklist**:

- [x] 1. Load feature spec from Input path
- [x] 2. Fill Technical Context (no NEEDS CLARIFICATION)
- [x] 3. Fill Constitution Check section
- [x] 4. Evaluate Constitution Check (PASS)
- [x] 5. Execute Phase 0 → research.md
- [x] 6. Execute Phase 1 → contracts, data-model.md, quickstart.md
- [x] 7. Re-evaluate Constitution Check (PASS)
- [x] 8. Plan Phase 2 → Task generation approach described
- [x] 9. STOP - Ready for /tasks command

**Artifacts Created**:

- ✅ research.md (6 technical decisions)
- ✅ data-model.md (User, UserProfile, UserRepository specifications)
- ✅ contracts/user.contract.md
- ✅ contracts/userProfile.contract.md
- ✅ contracts/userRepository.contract.md
- ✅ quickstart.md (validation guide)
- ✅ plan.md (this file)

---

**Next Command**: Run `@sdd-tasks feat-user-data-layer-model-repository` to generate the implementation tasks.

_Based on Constitution v2.1.1 - See `.specify/templates/constitution/` for standards_
