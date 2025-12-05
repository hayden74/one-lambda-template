# Research: Cognito JWT Authentication Middleware

## Decision: Use `jsonwebtoken` library for JWT validation

**Rationale**: Industry-standard, well-maintained library with 10M+ weekly downloads. Handles JWT parsing, signature verification, and claims validation. TypeScript-friendly with type definitions.

**Alternatives considered**:

- `jose`: Modern ES module library, but `jsonwebtoken` has broader ecosystem support
- Manual JWT validation: Rejected for security risk and complexity
- AWS SDK JWT validation: Not provided by SDK, would require custom implementation

**Implementation Notes**: Will use `jsonwebtoken.verify()` with public key from JWKS

---

## Decision: Use `jwks-rsa` library for Cognito public key management

**Rationale**: Specialized library for fetching and caching JWKS from OAuth2/OIDC providers. Handles key rotation, caching, and rate limiting automatically. 700K+ weekly downloads.

**Alternatives considered**:

- Manual JWKS fetching with `node-fetch`: More code, need to implement caching/rotation logic
- AWS SDK: No built-in JWKS client
- `node-jwks-rsa`: Less maintained alternative

**Implementation Notes**: Configure with Cognito JWKS URL: `https://cognito-idp.{region}.amazonaws.com/{userPoolId}/.well-known/jwks.json`

---

## Decision: Implement as Middy middleware following existing patterns

**Rationale**: Project already uses Middy framework (`@middy/core`) for middleware composition. Consistent with existing middleware in `src/lib/middy/` (validation, cors, errorHandler, securityHeaders).

**Alternatives considered**:

- Standalone function in router: Rejected for lack of reusability and inconsistency
- API Gateway Lambda Authorizer: More complex setup, harder to test, adds latency
- Custom middleware framework: Rejected for unnecessary complexity

**Implementation Notes**: Follow same pattern as `validation.ts` - export function returning `MiddlewareObj` with `before` hook

---

## Decision: Cache JWKS keys in-memory with TTL

**Rationale**: Cognito public keys change infrequently. In-memory caching reduces latency (no external HTTP call per request) and meets 99%+ cache hit rate requirement. Lambda execution context reuse provides natural caching.

**Alternatives considered**:

- No caching: 100+ ms overhead per request, violates performance requirements
- DynamoDB caching: Adds cost and latency, unnecessary complexity
- ElastiCache/Redis: Over-engineering for simple key caching

**Implementation Notes**: `jwks-rsa` provides built-in caching with configurable TTL (default 10 hours). Will configure cache: true, cacheMaxAge: 36000000 (10 hours)

---

## Decision: Fail securely on all validation errors

**Rationale**: Constitutional "Fail Secure" principle. Any validation failure (expired, invalid signature, wrong issuer, malformed) should deny access. No partial validation states.

**Alternatives considered**:

- Graceful degradation: Rejected for security risk
- Warning-only mode: Rejected for not meeting security requirements

**Implementation Notes**: Throw `AppError` with 401 status on any validation failure. Error messages user-friendly but no sensitive data exposure.

---

## Decision: Extract and attach user claims to request context

**Rationale**: Downstream handlers need user identity (`sub`) for authorization and business logic. Attach to `request.event.requestContext` for compatibility with API Gateway patterns.

**Alternatives considered**:

- Global/context storage: Not Lambda-safe, could leak between requests
- Separate claim extraction step: Adds complexity, validation already decodes token

**Implementation Notes**: After successful validation, attach decoded claims to `event.requestContext.authorizer = { claims: { sub, email, ... } }`

---

## Decision: Support clock skew tolerance of 60 seconds

**Rationale**: Constitutional security requirement (SR-002). Handles minor time synchronization differences between systems without rejecting valid tokens.

**Alternatives considered**:

- No tolerance: Risk of false rejections due to clock drift
- Larger tolerance (5+ minutes): Security risk, tokens valid beyond intended expiry

**Implementation Notes**: Configure `jsonwebtoken.verify()` with `clockTolerance: 60` (seconds)

---

## Decision: Log authentication failures without exposing sensitive data

**Rationale**: Constitutional security logging requirement. Need audit trail for security events, but must not log JWT tokens or sensitive claims (FR-011, SR-004).

**Alternatives considered**:

- No logging: Lose security audit trail
- Full logging: Risk exposing secrets in logs

**Implementation Notes**: Log only: timestamp, correlation ID, error type (expired/invalid/malformed), user ID (if token was valid enough to extract), no token values

---

## Decision: Refresh keys on signature verification failure

**Rationale**: Handles Cognito key rotation gracefully. If signature fails with cached keys, fetch fresh keys and retry once before failing (FR-009).

**Alternatives considered**:

- No refresh: Tokens fail during key rotation period
- Periodic background refresh: Adds complexity, `jwks-rsa` handles this

**Implementation Notes**: `jwks-rsa` automatically refetches on signature failure. Configure `rateLimit: true` to prevent abuse.

---

## Decision: Validate required claims (`sub`, `iss`, `exp`, `aud`)

**Rationale**: Constitutional "Complete Mediation" principle. Validate all security-relevant claims, not just signature (FR-014, SR-005).

**Alternatives considered**:

- Signature-only validation: Insufficient, doesn't verify token context
- All claims validation: Unnecessary, many claims are optional

**Implementation Notes**:

- `iss`: Must match `https://cognito-idp.{region}.amazonaws.com/{userPoolId}`
- `aud` or `client_id`: Must match configured App Client ID
- `exp`: Validated by `jsonwebtoken` with clock tolerance
- `sub`: Must be present (user identifier)

---

## Decision: Integrate with existing error handling (`AppError`)

**Rationale**: Project uses standardized `AppError` class for consistent error responses. Maintains consistency with existing auth and validation middleware.

**Alternatives considered**:

- Custom error types: Rejected for inconsistency
- HTTP status code strings: Less structured than `AppError`

**Implementation Notes**: Throw `AppError.unauthorized(message, context)` for all validation failures. Context includes error type for debugging (never includes token).

---

## Performance Benchmarks from Research

- JWT signature verification with RS256: ~5-10ms (local computation)
- JWKS fetch from Cognito: ~50-150ms (first request only)
- Cached validation: <1ms (in-memory operations)
- Expected p99 latency: <15ms (cached), <160ms (cache miss)

**Conclusion**: Easily meets <100ms requirement with caching

---

## Security Best Practices from Research

1. **RS256 Algorithm**: Cognito uses RS256 (RSA + SHA256), industry standard
2. **No `none` Algorithm**: Reject tokens with `alg: "none"` header
3. **Timing Attack Prevention**: Use constant-time comparison for sensitive operations (library handles this)
4. **Key Rotation**: Cognito rotates keys periodically, middleware must handle gracefully
5. **Issuer Validation**: Critical to prevent token substitution attacks

---

## NEEDS CLARIFICATION Status

✅ All technical context items resolved:

- Language: TypeScript 5.x / Node.js 22.x
- Dependencies: `jsonwebtoken`, `jwks-rsa`, existing `@middy/core`
- Testing: Vitest with existing patterns
- Performance: <100ms validation achievable with caching
- Constraints: Stateless Lambda, in-memory caching sufficient

**Ready for Phase 1: Design & Contracts**
