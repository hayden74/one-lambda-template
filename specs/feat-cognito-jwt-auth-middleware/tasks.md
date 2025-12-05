# Tasks: Cognito JWT Authentication Middleware

**Input**: Design documents from `specs/feat-cognito-jwt-auth-middleware/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)

```
1. Load plan.md from feature directory ✅
   → Tech stack: TypeScript 5.x, Node.js 22.x, Middy, jsonwebtoken, jwks-rsa
2. Load optional design documents ✅
   → data-model.md: JWT Token, User Claims, JWKS Key interfaces
   → contracts/: middleware-contract.md with 9 error scenarios
   → research.md: Library decisions, caching strategy, security approach
3. Generate tasks by category ✅
   → Setup: Dependencies, environment, types
   → Tests: Unit, security, integration (TDD approach)
   → Core: Middleware implementation, JWKS client, validation
   → Integration: Router update, claims attachment
   → Polish: Coverage verification, documentation
4. Apply task rules ✅
   → Different files = marked [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001-T032) ✅
6. Validate task completeness ✅
7. Return: SUCCESS (tasks ready for execution) ✅
```

---

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions
- All paths relative to repository root: `c:\Users\2020175\source\repos\cogira-backend\`

---

## Phase 3.1: Setup & Dependencies

- [x] **T001** Install JWT and JWKS dependencies in `src/` directory

  ```bash
  cd src
  npm install --save jsonwebtoken jwks-rsa
  npm install --save-dev @types/jsonwebtoken @types/jwks-rsa
  ```

- [x] **T002** Verify environment variables are configured (check `env/test.env` or deployment configs)

  - `AWS_REGION=ap-southeast-2`
  - `AWS_USER_POOL_ID=ap-southeast-2_sBj0gLxC1`
  - `AWS_APP_CLIENT_ID=3hh17f65qckgdoi3e0dlco46bb`
  - `NODE_ENV=development`
  - `LOG_LEVEL=info`

- [x] **T003** [P] Create type definitions file `src/lib/middy/jwtAuth.types.ts` with:
  - `JWTToken` interface (header, payload, signature)
  - `UserClaims` interface (sub, email, name, groups, etc.)
  - `ValidationResult` interface (success, claims, error)
  - `JWTAuthOptions` interface (region, userPoolId, appClientId, clockTolerance, cacheMaxAge)
  - `JWKSKey` interface (kid, kty, alg, use, n, e)
  - Export all interfaces for use by middleware and tests

---

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

### Unit Tests

- [x] **T004** [P] Create unit test file `src/lib/middy/jwtAuth.test.ts` with failing tests:
  - Test: validates valid JWT token and attaches claims to request context
  - Test: throws 401 error for missing Authorization header
  - Test: throws 401 error for invalid Authorization format (not "Bearer <token>")
  - Test: throws 401 error for malformed token (not three parts)
  - Test: throws 401 error for expired token
  - Test: throws 401 error for invalid signature
  - Test: throws 401 error for wrong issuer
  - Test: throws 401 error for wrong audience
  - Test: throws 401 error for missing required claims (sub)
  - Test: caches JWKS keys (verify no duplicate fetches)
  - Test: extracts user claims correctly (sub, email, name)
  - Mock: `jsonwebtoken.verify()`, `jwks-rsa` client, mock tokens

### Security Tests

- [x] **T005** [P] Create security test file `src/lib/middy/jwtAuth.security.test.ts` with failing tests:
  - Test: does not log JWT tokens in any scenario (verify logger.info/error calls)
  - Test: does not expose sensitive data in error messages
  - Test: prevents algorithm downgrade attacks (reject `alg: "none"`)
  - Test: handles key rotation gracefully (simulate JWKS refresh)
  - Test: handles concurrent requests safely (simulate parallel validation)
  - Test: validates token expiry with clock tolerance (60 seconds)
  - Mock: Time manipulation for expiry tests, parallel request simulation

### Integration Tests

- [x] **T006** [P] Create integration test file `tests/integration/jwtAuth.integration.test.ts` with failing tests:
  - Test: validates real Cognito token end-to-end (use test environment token)
  - Test: attaches claims to request context in handler flow
  - Test: returns correct 401 error responses for each failure scenario
  - Test: performs within SLA (<100ms p99 with caching)
  - Test: integrates with error handler middleware
  - Mock: May use test Cognito User Pool or mock JWKS endpoint for CI

---

## Phase 3.3: Core Implementation ✅ COMPLETE

### JWKS Client Configuration

- [x] **T007** ✅ Create JWKS client configuration in `src/lib/middy/jwtAuth.ts`:
  - ✅ Import `jwks-rsa` and configure `JwksClient` with:
    - ✅ `jwksUri`: Construct from env vars `https://cognito-idp.${region}.amazonaws.com/${userPoolId}/.well-known/jwks.json`
    - ✅ `cache: true`
    - ✅ `cacheMaxAge: 36000000` (10 hours)
    - ✅ `rateLimit: true`
  - ✅ Export `getSigningKey` function to fetch key by `kid`

### Token Extraction & Parsing

- [x] **T008** ✅ Implement token extraction from Authorization header:

  - ✅ Check `Authorization` header exists
  - ✅ Validate format: `Bearer <token>`
  - ✅ Extract token (remove "Bearer " prefix)
  - ✅ Throw `AppError(401, ...)` if missing or invalid format

- [x] **T009** ✅ Implement token decoding and header parsing:
  - ✅ Decode token header (without verification) to extract `kid`
  - ✅ Validate token structure (three parts separated by dots)
  - ✅ Throw `AppError(401, ...)` for malformed tokens

### Signature Verification

- [x] **T010** ✅ Implement signature verification:
  - ✅ Fetch signing key from JWKS client using `kid`
  - ✅ Use `jsonwebtoken.verify()` with:
    - ✅ `algorithms: ['RS256']` (no `none` allowed)
    - ✅ `clockTolerance: 60` seconds
    - ✅ Public key from JWKS
  - ✅ Catch verification errors and throw appropriate `AppError(401, ...)`
  - ✅ Handle JWKS fetch errors (throw "Unable to validate token")

### Claims Validation

- [x] **T011** ✅ Implement issuer validation:

  - ✅ Extract `iss` claim from decoded token
  - ✅ Compare with expected issuer: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`
  - ✅ Throw `AppError(401, "Invalid token")` if mismatch (via jwt.verify)

- [x] **T012** ✅ Implement audience validation:

  - ✅ Extract `aud` or `client_id` claim from decoded token
  - ✅ Compare with configured `AWS_APP_CLIENT_ID`
  - ✅ Throw `AppError(401, "Invalid token")` if mismatch (via jwt.verify)

- [x] **T013** ✅ Implement required claims validation:
  - ✅ Verify `sub` claim exists and is non-empty
  - ✅ Verify `iss`, `exp`, `aud` claims exist (handled by jwt.verify)
  - ✅ Throw `AppError(401, "Token missing required claim: sub (user ID)")` if sub missing

### Claims Extraction & Attachment

- [x] **T014** ✅ Implement claims extraction:

  - ✅ Extract user claims from validated token payload: `sub`, `email`, `email_verified`, `name`, `cognito:username`, `cognito:groups`, `auth_time`, `iat`
  - ✅ Transform to `UserClaims` interface format
  - ✅ Handle optional claims gracefully (undefined if not present)

- [x] **T015** ✅ Implement claims attachment to request context:
  - ✅ Attach extracted claims to `event.requestContext.authorizer = { claims: UserClaims }`
  - ✅ Ensure `sub` is always present (guaranteed by validation)
  - ✅ Log successful validation with correlation ID (no token in logs)

### Error Handling & Logging

- [x] **T016** ✅ Implement comprehensive error handling:

  - ✅ Map all error types to specific `AppError(401, ...)` messages:
    - ✅ Missing header: "Authorization header is required"
    - ✅ Invalid format: "Authorization header must be in format: Bearer <token>"
    - ✅ Malformed: "Invalid token structure - JWT must have 3 parts"
    - ✅ Expired: "Token has expired"
    - ✅ Invalid signature: "Invalid token"
    - ✅ Invalid issuer: "Invalid token"
    - ✅ Invalid audience: "Invalid token"
    - ✅ Missing claims: "Token missing required claim: sub (user ID)"
    - ✅ JWKS error: "Unable to verify token signature"
  - ✅ Ensure no token values in error messages

- [x] **T017** ✅ Implement security logging:
  - ✅ Log authentication failures with:
    - ✅ Correlation ID (requestId)
    - ✅ Error message
    - ✅ User ID (if extractable, otherwise omit)
    - ✅ Timestamp
    - ✅ Duration
  - ✅ Never log JWT tokens or sensitive claims
  - ✅ Use existing `logger` from `src/lib/logger.ts`

### Middleware Assembly

- [x] **T018** ✅ Create Middy middleware export function:
  - ✅ Export `jwtAuth(options?: JWTAuthOptions): MiddlewareObj`
  - ✅ Default options from environment variables
  - ✅ Return middleware object with `before` hook
  - ✅ Implement `before` hook that orchestrates:
    1. ✅ Token extraction (T008)
    2. ✅ Token parsing (T009)
    3. ✅ Signature verification (T010)
    4. ✅ Claims validation (T011-T013)
    5. ✅ Claims extraction & attachment (T014-T015)
    6. ✅ Error handling (T016-T017)

**Coverage:** 90.29% statements, 71.73% branches, 100% functions
**Tests:** 23/23 passing (13 unit + 10 security)

---

## Phase 3.4: Integration

- [ ] **T019** Update router to apply JWT middleware to protected routes in `src/lib/router.ts`:

  - Import `jwtAuth` from `src/lib/middy/jwtAuth`
  - Keep existing public paths array (signup, forgot-password, docs)
  - Remove TODO comment about JWT validation
  - Replace manual JWT check with middleware application:
    ```typescript
    const protectedHandler = isPublic ? handler : middy(handler).use(jwtAuth());
    ```
  - Ensure OPTIONS requests still bypass auth

- [ ] **T020** Test middleware integration with existing auth endpoints:

  - Verify `/api/v1/auth/signup` still works without JWT
  - Verify `/api/v1/auth/forgot-password` still works without JWT
  - Verify `/docs` and `/docs/openapi.json` still work without JWT
  - Verify other endpoints now require valid JWT

- [ ] **T021** Update handler to access claims from request context:
  - In any protected handler (e.g., user profile endpoint)
  - Access claims via `event.requestContext.authorizer.claims`
  - Verify `claims.sub` is available
  - Use claims for user identification in business logic

---

## Phase 3.5: Testing & Validation

### Unit Test Validation

- [ ] **T022** Run unit tests and achieve >90% coverage:
  ```bash
  cd src
  npm test -- jwtAuth.test.ts
  ```
  - Verify all 11 unit tests pass
  - Check coverage report: >90% statements, >85% branches
  - Fix any failing tests or coverage gaps

### Security Test Validation

- [ ] **T023** Run security tests and verify all pass:
  ```bash
  cd src
  npm test -- jwtAuth.security.test.ts
  ```
  - Verify all 6 security tests pass
  - Confirm no token logging in any scenario
  - Confirm no sensitive data in error messages

### Integration Test Validation

- [ ] **T024** Run integration tests and verify end-to-end flow:
  ```bash
  cd src
  npm test -- jwtAuth.integration.test.ts
  ```
  - Verify all 5 integration tests pass
  - Confirm real Cognito token validation works (or mocked JWKS)
  - Confirm performance within SLA (<100ms p99)

### Performance Validation

- [ ] **T025** [P] Validate token validation performance:
  - Add performance benchmark test (1000 iterations)
  - Measure p99 latency with cached JWKS keys
  - Verify p99 < 100ms (target: <15ms cached)
  - Measure cache hit rate (target: >99%)

### Manual Testing

- [ ] **T026** Manually test with real Cognito tokens:
  - Get valid JWT token from Cognito (use AWS CLI or auth flow)
  - Test protected endpoint with valid token → 200 OK
  - Test protected endpoint without token → 401 Unauthorized
  - Test protected endpoint with expired token → 401 Unauthorized
  - Test protected endpoint with invalid signature → 401 Unauthorized
  - Verify error messages are user-friendly

---

## Phase 3.6: Polish & Documentation

- [ ] **T027** [P] Verify error responses match contract specification:

  - Check all 9 error scenarios from `contracts/middleware-contract.md`
  - Ensure status codes are 401 for all auth failures
  - Ensure error message format matches contract

- [ ] **T028** [P] Add JSDoc comments to middleware and types:

  - Document `jwtAuth()` function with usage examples
  - Document all interfaces in `jwtAuth.types.ts`
  - Add inline comments for complex validation logic

- [ ] **T029** [P] Update main README at `README.md`:

  - Add section on JWT authentication
  - Document middleware usage with code example
  - Document environment variables required
  - Add troubleshooting section for common issues

- [ ] **T030** [P] Update security documentation at `docs/security.md`:

  - Document JWT validation implementation
  - Document JWKS caching strategy
  - Document security logging approach
  - Reference middleware location and usage

- [ ] **T031** Run full test suite and verify all pass:

  ```bash
  cd src
  npm test
  ```

  - All unit tests pass
  - All security tests pass
  - All integration tests pass
  - Overall coverage >85%

- [ ] **T032** Final security audit checklist:
  - [ ] No JWT tokens logged anywhere (grep logs for "Bearer", "eyJ")
  - [ ] No sensitive data in error messages (verify all error texts)
  - [ ] Clock tolerance properly configured (60 seconds)
  - [ ] JWKS caching working (check CloudWatch or local logs)
  - [ ] Key rotation handling tested (security test)
  - [ ] Performance within SLA (<100ms p99)
  - [ ] All constitutional requirements met (review Constitution Check in plan.md)

---

## Dependencies

**Sequential Dependencies**:

- T001 (install deps) → T007-T018 (implementation uses deps)
- T002 (env vars) → T007 (JWKS config needs env vars)
- T003 (types) → T004-T006, T007-T018 (all code uses types)
- T004-T006 (tests) → T022-T024 (test validation)
- T007-T018 (implementation) → T019-T021 (integration)
- T019 (router update) → T020 (integration test)
- T022-T024 (test validation) → T031 (full test suite)

**Parallel Groups** (can run simultaneously):

- [P] T003 (types)
- [P] T004, T005, T006 (test files - different files)
- [P] T025, T027, T028, T029, T030 (polish tasks - different files)

**TDD Flow**:

1. T003 (types) → T004-T006 (write failing tests)
2. Verify tests fail
3. T007-T018 (implement to make tests pass)
4. T022-T024 (verify tests pass)

---

## Parallel Execution Examples

### Group 1: Test File Creation (After T003)

```bash
# Launch T004-T006 together:
Task: "Create unit test file src/lib/middy/jwtAuth.test.ts"
Task: "Create security test file src/lib/middy/jwtAuth.security.test.ts"
Task: "Create integration test file tests/integration/jwtAuth.integration.test.ts"
```

### Group 2: Polish Tasks (After T026)

```bash
# Launch T027-T030 together:
Task: "Verify error responses match contract"
Task: "Add JSDoc comments"
Task: "Update README.md"
Task: "Update docs/security.md"
```

---

## Task Validation Checklist

_Verified during task generation_

- [x] All contracts have corresponding tests (middleware-contract.md → T004-T006)
- [x] All entities have type definitions (JWT Token, User Claims → T003)
- [x] All tests come before implementation (T004-T006 → T007-T018)
- [x] Parallel tasks are truly independent (different files)
- [x] Each task specifies exact file path
- [x] No task modifies same file as another [P] task
- [x] TDD approach: failing tests first, then implementation
- [x] Performance requirements addressed (T025)
- [x] Security requirements addressed (T005, T023, T032)
- [x] Integration points covered (T019-T021)
- [x] Documentation complete (T028-T030)

---

## Notes

- **TDD Critical**: T004-T006 must fail before implementing T007-T018
- **Security Critical**: T005 and T032 verify no token logging (constitutional requirement)
- **Performance Critical**: T025 verifies <100ms p99 latency (constitutional requirement)
- **Integration Critical**: T019 removes TODO comment and implements proper JWT validation
- **[P] markers**: Tasks with same [P] group can run in parallel
- **Commit strategy**: Commit after each phase (3.1, 3.2, 3.3, 3.4, 3.5, 3.6)
- **File locations**: All middleware code in `src/lib/middy/`, follow existing patterns

---

## Success Criteria

Upon completion of all tasks:

✅ JWT authentication middleware fully implemented  
✅ All tests passing (unit, security, integration)  
✅ Test coverage >90% for middleware  
✅ Performance <100ms p99 validation latency  
✅ No token logging or sensitive data exposure  
✅ Router updated with middleware applied to protected routes  
✅ Public routes (signup, forgot-password, docs) still accessible  
✅ Documentation complete and accurate  
✅ All constitutional requirements satisfied

**Total Tasks**: 32 (Setup: 3, Tests: 3, Implementation: 12, Integration: 3, Validation: 5, Polish: 6)

---

_Generated from plan.md, data-model.md, contracts/middleware-contract.md, research.md, quickstart.md_
