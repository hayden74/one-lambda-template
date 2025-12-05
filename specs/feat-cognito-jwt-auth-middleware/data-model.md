# Data Model: Cognito JWT Authentication Middleware

## Overview

This middleware validates JWT tokens and extracts user claims. It doesn't persist data but works with in-memory representations and request context.

---

## Entities

### JWT Token (Transient)

**Description**: Authentication credential passed in Authorization header, validated and decoded by middleware.

**Structure**:

```typescript
interface JWTToken {
  // Header
  header: {
    alg: string; // Algorithm (must be RS256)
    kid: string; // Key ID for JWKS lookup
    typ: string; // Token type (JWT)
  };

  // Payload (Claims)
  payload: {
    sub: string; // User ID (required)
    email?: string; // User email
    email_verified?: boolean; // Email verification status
    name?: string; // User full name
    iss: string; // Issuer (Cognito User Pool URL) (required)
    aud: string; // Audience (App Client ID) (required)
    exp: number; // Expiry timestamp (required)
    iat: number; // Issued at timestamp
    token_use: string; // Token type (id or access)
    auth_time?: number; // Authentication timestamp
    'cognito:username'?: string; // Cognito username
    'cognito:groups'?: string[]; // User groups (for future authorization)
  };

  // Signature (validated against JWKS)
  signature: string;
}
```

**Validation Rules**:

- Token format must be three base64url-encoded parts separated by dots
- `header.alg` must be RS256 (no `none` algorithm)
- `header.kid` must match a key in JWKS
- `payload.sub` must be present and non-empty
- `payload.iss` must match `https://cognito-idp.{region}.amazonaws.com/{userPoolId}`
- `payload.aud` or `payload.client_id` must match configured App Client ID
- `payload.exp` must be in the future (with 60-second clock tolerance)
- Signature must be valid when verified with public key from JWKS

---

### User Claims (Extracted)

**Description**: Validated and extracted claims from JWT token, attached to request context for downstream handlers.

**Structure**:

```typescript
interface UserClaims {
  sub: string; // User ID (primary identifier)
  email?: string; // User email
  email_verified?: boolean; // Email verification status
  name?: string; // User full name
  cognitoUsername?: string; // Cognito username
  groups?: string[]; // User groups (for authorization)
  authTime?: number; // When user authenticated
  tokenIssued?: number; // When token was issued
}
```

**Usage**:

- Attached to `event.requestContext.authorizer = { claims: UserClaims }`
- Available to all downstream handlers after middleware validation
- Used for user identification, logging, and business logic

**Validation Rules**:

- `sub` is mandatory (validation fails without it)
- Other fields are optional but validated if present
- No sensitive data (tokens, passwords) included

---

### JWKS Public Key (Cached)

**Description**: RSA public key fetched from Cognito, used to verify JWT signatures.

**Structure**:

```typescript
interface JWKSKey {
  kid: string; // Key ID (matches JWT header.kid)
  kty: string; // Key type (RSA)
  alg: string; // Algorithm (RS256)
  use: string; // Key usage (sig for signature)
  n: string; // RSA modulus (base64url-encoded)
  e: string; // RSA exponent (base64url-encoded)
}
```

**Caching**:

- Fetched from: `https://cognito-idp.{region}.amazonaws.com/{userPoolId}/.well-known/jwks.json`
- Cached in-memory for 10 hours (36000000 ms)
- Auto-refreshed on signature verification failure (key rotation)
- Rate-limited to prevent abuse (handled by `jwks-rsa`)

**Validation Rules**:

- `kty` must be "RSA"
- `alg` must be "RS256"
- `use` must be "sig"
- `kid` must match JWT header

---

### Validation Result (Internal)

**Description**: Outcome of middleware validation, determines request flow.

**Structure**:

```typescript
interface ValidationResult {
  success: boolean;
  claims?: UserClaims; // Present if success = true
  error?: {
    type:
      | 'missing'
      | 'malformed'
      | 'expired'
      | 'invalid_signature'
      | 'invalid_issuer'
      | 'invalid_audience'
      | 'missing_claims'
      | 'jwks_error';
    message: string; // User-friendly error message
    correlationId: string; // For log correlation
  };
}
```

**Flow**:

- **Success**: Attach claims to request context, proceed to handler
- **Failure**: Throw `AppError.unauthorized()`, return 401 to client

---

## Relationships

```
JWT Token
  └─> (validated against) JWKS Public Key
       └─> (results in) Validation Result
            └─> (extracts) User Claims
                 └─> (attached to) Request Context
```

---

## Configuration

**Environment Variables** (from Technical Context):

```typescript
interface MiddlewareConfig {
  AWS_REGION: string; // e.g., "ap-southeast-2"
  AWS_USER_POOL_ID: string; // e.g., "ap-southeast-2_sBj0gLxC1"
  AWS_APP_CLIENT_ID: string; // e.g., "3hh17f65qckgdoi3e0dlco46bb"
}
```

**Derived Configuration**:

```typescript
interface RuntimeConfig {
  jwksUri: string; // Constructed from region and pool ID
  issuer: string; // Expected iss claim value
  audience: string; // Expected aud claim value
  clockTolerance: number; // 60 seconds
  cacheMaxAge: number; // 36000000 ms (10 hours)
}
```

---

## State Management

**In-Memory Cache** (Lambda execution context):

- JWKS keys cached per Lambda container
- Survives across invocations (Lambda warm starts)
- No persistent state, no cross-container sharing
- Cache cleared on Lambda cold start (acceptable)

**Request Context** (per-request):

- User claims attached to `event.requestContext.authorizer`
- Scoped to single request, no cross-request leakage
- Cleared automatically when request completes

---

## Security Considerations

1. **No Token Storage**: JWT tokens never persisted, only validated and discarded
2. **No Claim Logging**: User claims only logged as structured metadata (no PII in plain logs)
3. **Timing Safety**: `jsonwebtoken` library uses constant-time comparison for signatures
4. **Cache Safety**: In-memory cache is Lambda container-scoped, no cross-tenant leakage
5. **Error Messages**: Validation errors return generic messages, no token fragments exposed

---

## Example Flow

```
1. Request arrives with Authorization: Bearer <token>
2. Middleware extracts token from header
3. Decode token header to get kid
4. Fetch/cache public key from JWKS (using kid)
5. Verify token signature with public key
6. Validate expiry (with 60s tolerance)
7. Validate issuer matches Cognito User Pool
8. Validate audience matches App Client ID
9. Extract required claims (sub, email, etc.)
10. Attach claims to event.requestContext.authorizer
11. Proceed to handler OR throw AppError on failure
```

---

## Type Definitions Location

**File**: `src/lib/middy/jwtAuth.types.ts`

**Exports**:

- `JWTToken` interface
- `UserClaims` interface
- `ValidationResult` interface
- `JWTAuthOptions` interface (middleware configuration)
- `JWKSKey` interface

**Usage**:

```typescript
import { UserClaims } from '../lib/middy/jwtAuth.types';

// In handler
const claims = event.requestContext.authorizer?.claims as UserClaims;
const userId = claims.sub;
```
