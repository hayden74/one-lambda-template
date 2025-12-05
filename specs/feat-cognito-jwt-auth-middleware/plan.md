# Implementation Plan: Cognito JWT Authentication Middleware

**Branch**: `feat-cognito-jwt-auth-middleware` | **Date**: 2025-11-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/feat-cognito-jwt-auth-middleware/spec.md`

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

Implement reusable Middy middleware for JWT token validation that validates signature using Cognito public keys (JWKS), checks token expiry, verifies issuer and audience claims, extracts user claims (especially `sub`), and attaches them to the request context. This addresses the TODO comment in the router and ensures all protected endpoints have proper authentication.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 22.x LTS  
**Primary Dependencies**: `@middy/core`, `jsonwebtoken`, `jwks-rsa` (for Cognito JWKS), `@aws-sdk/client-cognito-identity-provider`  
**Storage**: In-memory cache for JWKS public keys (with TTL and refresh logic)  
**Testing**: Vitest for unit/integration/security tests, OpenAPI contract validation  
**Target Platform**: AWS Lambda with API Gateway (Node.js 22.x runtime)  
**Project Type**: Single backend project (Lambda-based serverless API)  
**Performance Goals**: <100ms token validation latency (p99), 99%+ cache hit rate for public keys  
**Constraints**: <200ms p95 API response (constitutional requirement), stateless validation, fail-secure on errors  
**Scale/Scope**: Reusable middleware for all protected endpoints, handle Cognito key rotation automatically

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Architecture Standards

- [x] **Layered Architecture**: Middleware follows handler → middleware → service pattern ✅
- [x] **Feature-based Organization**: Middleware in `src/lib/middy/` per existing convention ✅
- [x] **Single Responsibility**: Middleware focuses solely on JWT validation ✅
- [x] **Stateless Design**: No persistent state in Lambda, only in-memory caching ✅
- [x] **API Security**: Implements JWT authentication requirement from API Design Standards ✅

### Security Standards

- [x] **JWT Authentication**: Implements constitutional JWT Bearer token requirement ✅
- [x] **Defense in Depth**: Validates signature, expiry, issuer, audience (multiple layers) ✅
- [x] **Fail Secure**: Denies access on any validation failure ✅
- [x] **Zero Trust**: Validates every token on every request ✅
- [x] **No Secret Logging**: JWT tokens and sensitive claims never logged ✅
- [x] **Security Logging**: Logs authentication failures with correlation IDs ✅
- [x] **Input Validation**: Validates token format and required claims ✅

### Testing Standards

- [x] **Test Coverage**: Target 90%+ coverage for security-critical middleware ✅
- [x] **Test Organization**: Unit tests colocated (`.test.ts`), security tests (`.security.test.ts`), integration tests in `tests/integration/` ✅
- [x] **Security Testing**: Test all failure scenarios (expired, invalid signature, wrong issuer, malformed) ✅
- [x] **Contract Testing**: Validate middleware contract with mock handlers ✅

### Performance Standards

- [x] **Response Time**: <100ms validation contributes to <200ms p95 API response ✅
- [x] **Caching Strategy**: JWKS caching reduces external requests by 99%+ ✅
- [x] **Concurrent Safety**: In-memory cache handles concurrent requests safely ✅

### Complexity Check

- [x] **No Unnecessary Complexity**: Middleware pattern already established, following existing conventions ✅
- [x] **No Additional Projects**: Single backend project maintained ✅
- [x] **Justified Dependencies**: `jsonwebtoken` and `jwks-rsa` are industry-standard libraries ✅

**GATE STATUS**: ✅ **PASS** - All constitutional requirements satisfied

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

**Status**: ✅ **COMPLETE**

### Research Questions Addressed

1. **JWT Validation Library**: Which library for JWT validation?

   - ✅ Decision: `jsonwebtoken` (industry standard, 10M+ weekly downloads)

2. **JWKS Management**: How to fetch and cache Cognito public keys?

   - ✅ Decision: `jwks-rsa` (specialized JWKS library with caching/rotation)

3. **Middleware Pattern**: How to integrate with existing architecture?

   - ✅ Decision: Middy middleware following existing patterns in `src/lib/middy/`

4. **Caching Strategy**: How to cache public keys efficiently?

   - ✅ Decision: In-memory caching via `jwks-rsa` (10-hour TTL, 99%+ hit rate)

5. **Error Handling**: How to handle validation failures?

   - ✅ Decision: Fail securely with `AppError.unauthorized()`, no sensitive data exposure

6. **Claims Extraction**: How to pass user claims to handlers?

   - ✅ Decision: Attach to `event.requestContext.authorizer.claims`

7. **Key Rotation**: How to handle Cognito key rotation?

   - ✅ Decision: `jwks-rsa` auto-refreshes on signature failure

8. **Performance**: Can we meet <100ms validation requirement?
   - ✅ Decision: Yes, ~5-10ms cached validation, <160ms worst case

### Key Technical Decisions

All decisions documented in [research.md](./research.md) with rationale and alternatives considered.

**Output**: ✅ `research.md` created with all NEEDS CLARIFICATION resolved

## Phase 1: Design & Contracts

**Status**: ✅ **COMPLETE**

### Design Artifacts Created

1. **Data Model** → `data-model.md` ✅

   - JWT Token structure (header, payload, signature)
   - User Claims interface (extracted from token)
   - JWKS Public Key structure (for signature verification)
   - Validation Result flow
   - Configuration interfaces
   - Type definitions location (`jwtAuth.types.ts`)

2. **API Contracts** → `contracts/middleware-contract.md` ✅

   - Middleware signature and configuration options
   - Input contract (Authorization header format)
   - Output contract (success: claims attached, failure: 401 errors)
   - 9 specific error scenarios with exact response formats
   - Behavioral contracts (stateless, performance, concurrent-safe, fail-secure)
   - Integration contracts (with API Gateway, error handler, router)
   - Test contracts (unit, security, integration)
   - Example usage patterns

3. **Test Scenarios** → Extracted from spec ✅

   - **Unit Tests**: Token validation, error handling, caching
   - **Security Tests**: No token logging, timing attacks, key rotation
   - **Integration Tests**: Real Cognito tokens, end-to-end flow, performance
   - All test files: `jwtAuth.test.ts`, `jwtAuth.security.test.ts`, `jwtAuth.integration.test.ts`

4. **Quickstart Guide** → `quickstart.md` ✅
   - Environment setup instructions
   - Basic and custom usage examples
   - Testing with real Cognito tokens (AWS CLI commands)
   - Running all test suites
   - Debugging guide (common issues and solutions)
   - Performance validation approach
   - Integration with existing router
   - Verification checklist

### Contract Test Strategy

**Test Organization**:

- `src/lib/middy/jwtAuth.test.ts` - Unit tests (colocated)
- `src/lib/middy/jwtAuth.security.test.ts` - Security tests (colocated)
- `tests/integration/jwtAuth.integration.test.ts` - Integration tests

**Test Coverage Requirements**:

- Unit: >90% code coverage
- Security: All attack vectors tested
- Integration: Real Cognito token validation

**Output**: ✅ data-model.md, contracts/, quickstart.md created

## Phase 2: Task Planning Approach

_This section describes what the /tasks command will do - DO NOT execute during /plan_

### Task Generation Strategy

**Source Documents**:

- `data-model.md` → Type definitions and interfaces
- `contracts/middleware-contract.md` → Test specifications
- `quickstart.md` → Integration steps
- `research.md` → Technical decisions

**Task Categories**:

1. **Setup Tasks** (1-3):

   - Install dependencies (`jsonwebtoken`, `jwks-rsa`)
   - Configure environment variables
   - Update TypeScript types

2. **Type Definition Tasks** (4-5) [P]:

   - Create `jwtAuth.types.ts` with interfaces
   - Export types for handler usage

3. **Test Setup Tasks** (6-8) [P]:

   - Create unit test file with failing tests
   - Create security test file with failing tests
   - Create integration test file with failing tests

4. **Core Implementation Tasks** (9-15):

   - Implement JWKS client configuration
   - Implement token extraction from header
   - Implement token decoding and parsing
   - Implement signature verification
   - Implement expiry validation (with clock tolerance)
   - Implement issuer validation
   - Implement audience validation

5. **Claims Management Tasks** (16-17):

   - Implement claims extraction
   - Implement claims attachment to request context

6. **Error Handling Tasks** (18-20):

   - Implement error responses for all failure cases
   - Implement security logging (no token exposure)
   - Integrate with existing `AppError` class

7. **Integration Tasks** (21-23):

   - Update router to apply middleware to protected routes
   - Test with existing endpoints
   - Verify public routes bypass middleware

8. **Testing & Validation Tasks** (24-28):

   - Run unit tests (ensure >90% coverage)
   - Run security tests (verify no token logging)
   - Run integration tests (real Cognito tokens)
   - Performance testing (verify <100ms p99)
   - Security audit (verify no sensitive data exposure)

9. **Documentation Tasks** (29-30):
   - Update README with middleware usage
   - Add code examples and troubleshooting guide

### Ordering Strategy

**Dependency Order**:

1. Setup (install deps, configure env) - MUST run first
2. Types (interfaces) - needed by all code
3. Tests (TDD: write failing tests) - before implementation
4. Core implementation (middleware logic) - make tests pass
5. Integration (router updates) - after middleware complete
6. Validation (run all tests) - final verification
7. Documentation - last step

**Parallel Execution**:

- [P] marks tasks that can run in parallel (independent files)
- Type definitions [P]
- Test file creation [P]
- Individual validation checks [P]

**Estimated Output**: ~30 numbered, dependency-ordered tasks in tasks.md

### Test-Driven Development Flow

```
1. Write failing unit tests → implement → tests pass
2. Write failing security tests → implement → tests pass
3. Write failing integration tests → implement → tests pass
4. Refactor and optimize
5. Validate all requirements met
```

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation

_These phases are beyond the scope of the /plan command_

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking

_No constitutional violations - this section is empty_

**Status**: ✅ All constitutional requirements satisfied

- No new projects added (single backend maintained)
- Middleware pattern already established
- Dependencies are industry-standard libraries
- Follows existing architectural patterns
- No unnecessary abstraction layers

## Progress Tracking

_This checklist is updated during execution flow_

**Phase Status**:

- [x] Phase 0: Research complete (/plan command) ✅
- [x] Phase 1: Design complete (/plan command) ✅
- [x] Phase 2: Task planning complete (/plan command - describe approach only) ✅
- [ ] Phase 3: Tasks generated (/tasks command) - NEXT STEP
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:

- [x] Initial Constitution Check: PASS ✅
- [x] Post-Design Constitution Check: PASS ✅
- [x] All NEEDS CLARIFICATION resolved ✅
- [x] Complexity deviations documented (none required) ✅

**Artifacts Generated**:

- [x] `research.md` - Technical decisions and rationale ✅
- [x] `data-model.md` - Type definitions and structures ✅
- [x] `contracts/middleware-contract.md` - Middleware API contract ✅
- [x] `quickstart.md` - Usage guide and testing instructions ✅
- [x] `plan.md` - This implementation plan ✅

**Ready for Next Phase**: ✅ Run `@sdd-tasks feat-cognito-jwt-auth-middleware` to generate tasks.md

---

_Based on Constitution v2.1.1 - See `.specify/memory/constitution/`_
