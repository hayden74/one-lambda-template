# Middleware Contract: JWT Authentication

## Contract Overview

This document defines the contract for the JWT authentication middleware. It specifies the expected behavior, inputs, outputs, and error conditions.

---

## Middleware Signature

```typescript
import type { MiddlewareObj } from '@middy/core';
import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';

export function jwtAuth(
  options?: JWTAuthOptions
): MiddlewareObj<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>;
```

---

## Configuration Options

```typescript
interface JWTAuthOptions {
  /**
   * AWS region where Cognito User Pool is hosted
   * Default: process.env.AWS_REGION
   */
  region?: string;

  /**
   * Cognito User Pool ID
   * Default: process.env.AWS_USER_POOL_ID
   */
  userPoolId?: string;

  /**
   * Cognito App Client ID
   * Default: process.env.AWS_APP_CLIENT_ID
   */
  appClientId?: string;

  /**
   * Clock tolerance for token expiry validation (seconds)
   * Default: 60
   */
  clockTolerance?: number;

  /**
   * JWKS cache max age (milliseconds)
   * Default: 36000000 (10 hours)
   */
  cacheMaxAge?: number;
}
```

---

## Input Contract

### Required Headers

```typescript
{
  "Authorization": "Bearer <jwt_token>"
}
```

**Validation**:

- Header name is case-insensitive
- Value must start with "Bearer " prefix
- Token must be non-empty after prefix

### JWT Token Format

```
<header>.<payload>.<signature>
```

Each part is base64url-encoded:

- **Header**: `{ "alg": "RS256", "kid": "<key_id>", "typ": "JWT" }`
- **Payload**: `{ "sub": "<user_id>", "iss": "<issuer>", "exp": <timestamp>, "aud": "<audience>", ... }`
- **Signature**: RS256 signature over `<header>.<payload>`

---

## Output Contract

### Success Case

**Behavior**: Middleware passes, handler is invoked

**Side Effect**: User claims attached to event

```typescript
event.requestContext.authorizer = {
  claims: {
    sub: string;              // User ID
    email?: string;           // User email
    email_verified?: boolean;
    name?: string;
    cognitoUsername?: string;
    groups?: string[];
    authTime?: number;
    tokenIssued?: number;
  }
};
```

**Handler Access**:

```typescript
export const handler = middy(async (event: APIGatewayProxyEventV2) => {
  const claims = event.requestContext.authorizer?.claims;
  const userId = claims.sub; // Guaranteed to exist
  // ... business logic
});
```

### Failure Cases

**All failures throw `AppError.unauthorized()`** with 401 status

#### 1. Missing Authorization Header

```json
{
  "statusCode": 401,
  "body": {
    "error": "Missing Authorization header"
  }
}
```

**Trigger**: No `Authorization` header in request

---

#### 2. Invalid Authorization Format

```json
{
  "statusCode": 401,
  "body": {
    "error": "Invalid Authorization header format. Expected: Bearer <token>"
  }
}
```

**Trigger**: Header doesn't start with "Bearer " or token is empty

---

#### 3. Malformed Token

```json
{
  "statusCode": 401,
  "body": {
    "error": "Malformed JWT token"
  }
}
```

**Trigger**: Token is not three base64url-encoded parts separated by dots

---

#### 4. Expired Token

```json
{
  "statusCode": 401,
  "body": {
    "error": "Token has expired"
  }
}
```

**Trigger**: `exp` claim is in the past (beyond clock tolerance)

---

#### 5. Invalid Signature

```json
{
  "statusCode": 401,
  "body": {
    "error": "Invalid token signature"
  }
}
```

**Trigger**: Signature verification fails with JWKS public key

---

#### 6. Invalid Issuer

```json
{
  "statusCode": 401,
  "body": {
    "error": "Invalid token issuer"
  }
}
```

**Trigger**: `iss` claim doesn't match expected Cognito User Pool URL

---

#### 7. Invalid Audience

```json
{
  "statusCode": 401,
  "body": {
    "error": "Invalid token audience"
  }
}
```

**Trigger**: Neither `aud` nor `client_id` claim matches App Client ID

---

#### 8. Missing Required Claims

```json
{
  "statusCode": 401,
  "body": {
    "error": "Token missing required claims"
  }
}
```

**Trigger**: `sub`, `iss`, `exp`, or `aud` claim is missing

---

#### 9. JWKS Fetch Error

```json
{
  "statusCode": 401,
  "body": {
    "error": "Unable to validate token"
  }
}
```

**Trigger**: JWKS endpoint unreachable or returns invalid data

---

## Behavioral Contracts

### BC-001: Stateless Validation

**Contract**: Middleware must not maintain state across requests

**Verification**:

- No shared mutable variables outside Lambda container scope
- Each request validated independently
- JWKS cache is read-only after initialization

---

### BC-002: Performance Guarantee

**Contract**: Token validation must complete within 100ms (p99)

**Verification**:

- Cached validation: <5ms
- Cache miss (JWKS fetch): <200ms
- No blocking operations in hot path

---

### BC-003: Concurrent Safety

**Contract**: Middleware must handle concurrent requests safely

**Verification**:

- JWKS cache uses thread-safe operations
- No race conditions in key fetching
- `jwks-rsa` library handles concurrency

---

### BC-004: Fail-Secure

**Contract**: Any validation error must deny access

**Verification**:

- No partial validation states
- Exception thrown on first failure
- No fallback to unauthenticated access

---

### BC-005: No Token Logging

**Contract**: JWT tokens must never be logged

**Verification**:

- Logger never receives token strings
- Error messages don't include token fragments
- Correlation IDs used instead of tokens

---

### BC-006: Claims Availability

**Contract**: On success, claims must be available to handler

**Verification**:

- Claims attached to `event.requestContext.authorizer`
- `sub` claim guaranteed to exist
- Claims structure matches `UserClaims` interface

---

## Integration Contract

### With API Gateway

```typescript
// Middleware applied to handler
export const handler = middy(baseHandler)
  .use(cors()) // Before: CORS headers
  .use(jwtAuth()) // Before: JWT validation
  .use(errorHandler()); // After: Error handling
```

**Requirements**:

- Must be applied in `before` phase
- Must run after CORS (OPTIONS requests bypass auth)
- Must run before business logic
- Errors caught by error handler middleware

---

### With Error Handler

**Contract**: All authentication errors are `AppError` instances

```typescript
try {
  await jwtAuth().before(request);
} catch (error) {
  // error is AppError with statusCode: 401
  // error.message is user-friendly
  // error.context has correlation ID
}
```

---

### With Router

**Contract**: Router applies middleware only to protected routes

```typescript
// Public routes (no JWT auth)
const publicPaths = [
  '/api/v1/auth/signup',
  '/api/v1/auth/forgot-password',
  '/docs',
  '/docs/openapi.json',
];

// Protected routes (JWT auth required)
// All other routes under /api/v1/*
```

---

## Test Contracts

### Unit Test Contract

**File**: `src/lib/middy/jwtAuth.test.ts`

**Must Test**:

1. Valid token → claims attached
2. Missing header → 401 error
3. Invalid format → 401 error
4. Expired token → 401 error
5. Invalid signature → 401 error
6. Wrong issuer → 401 error
7. Wrong audience → 401 error
8. Missing claims → 401 error
9. JWKS caching works
10. Claims extraction correct

---

### Security Test Contract

**File**: `src/lib/middy/jwtAuth.security.test.ts`

**Must Test**:

1. No token logging in any scenario
2. No sensitive data in error messages
3. Timing attack prevention (constant time)
4. Key rotation handling
5. Algorithm downgrade prevention (no `none`)
6. Concurrent request safety

---

### Integration Test Contract

**File**: `tests/integration/jwtAuth.integration.test.ts`

**Must Test**:

1. Real Cognito token validation (test environment)
2. End-to-end request flow with middleware
3. Claims available in handler
4. Error responses match contract
5. Performance within SLA

---

## Version Compatibility

**API Gateway Event Version**: V2 (`APIGatewayProxyEventV2`)

**Middy Version**: ^5.0.0

**Node.js Version**: 20.x LTS

**Breaking Changes**: None (new middleware, no existing API changes)

---

## Example Usage

```typescript
import middy from '@middy/core';
import { jwtAuth } from './lib/middy/jwtAuth';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';

const baseHandler = async (event: APIGatewayProxyEventV2) => {
  // Claims guaranteed to exist here
  const userId = event.requestContext.authorizer.claims.sub;

  return {
    statusCode: 200,
    body: JSON.stringify({ userId }),
  };
};

export const handler = middy(baseHandler).use(jwtAuth());
```

---

## Contract Version

**Version**: 1.0.0  
**Date**: 2025-11-17  
**Status**: Draft (Ready for implementation)
