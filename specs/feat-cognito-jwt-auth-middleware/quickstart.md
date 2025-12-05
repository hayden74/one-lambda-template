# Quickstart: JWT Authentication Middleware

This guide walks through using and testing the JWT authentication middleware.

---

## Prerequisites

- Node.js 22.x LTS installed
- AWS Cognito User Pool configured (see env vars below)
- Development environment set up (`npm install` in `src/`)

---

## Environment Configuration

Set these environment variables (or add to `env/test.env`):

```bash
AWS_REGION=ap-southeast-2
AWS_USER_POOL_ID=ap-southeast-2_sBj0gLxC1
AWS_APP_CLIENT_ID=3hh17f65qckgdoi3e0dlco46bb
NODE_ENV=development
LOG_LEVEL=info
```

---

## Installation

The middleware requires these dependencies (add to `src/package.json`):

```bash
cd src
npm install --save jsonwebtoken jwks-rsa
npm install --save-dev @types/jsonwebtoken @types/jwks-rsa
```

---

## Basic Usage

### 1. Apply Middleware to Protected Endpoint

```typescript
// src/features/users/user.handler.ts
import middy from '@middy/core';
import { jwtAuth } from '../../lib/middy/jwtAuth';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';

const getUserProfile = async (event: APIGatewayProxyEventV2) => {
  // User claims are automatically available
  const userId = event.requestContext.authorizer.claims.sub;
  const userEmail = event.requestContext.authorizer.claims.email;

  // Your business logic here
  return {
    statusCode: 200,
    body: JSON.stringify({
      userId,
      email: userEmail,
      message: 'User profile retrieved successfully',
    }),
  };
};

export const handler = middy(getUserProfile).use(jwtAuth()); // That's it!
```

---

### 2. Custom Configuration (Optional)

```typescript
import { jwtAuth } from '../../lib/middy/jwtAuth';

export const handler = middy(getUserProfile).use(
  jwtAuth({
    region: 'ap-southeast-2', // Override region
    userPoolId: 'custom-pool-id', // Override pool ID
    clockTolerance: 120, // 2-minute clock skew
    cacheMaxAge: 3600000, // 1-hour cache
  })
);
```

---

## Testing with Real Tokens

### Step 1: Get a Valid JWT Token

Use AWS Cognito to authenticate and get a token:

```bash
# Using AWS CLI (replace with your credentials)
aws cognito-idp initiate-auth \
  --auth-flow USER_PASSWORD_AUTH \
  --client-id 3hh17f65qckgdoi3e0dlco46bb \
  --auth-parameters USERNAME=test@cognizant.com,PASSWORD=YourPassword123! \
  --region ap-southeast-2
```

**Response** (extract `IdToken`):

```json
{
  "AuthenticationResult": {
    "IdToken": "eyJraWQiOiJ...",
    "AccessToken": "eyJraWQiOiJ...",
    "RefreshToken": "eyJjdHki..."
  }
}
```

---

### Step 2: Test Protected Endpoint

```bash
# Valid token (should return 200)
curl -X GET http://localhost:3000/api/v1/users/profile \
  -H "Authorization: Bearer eyJraWQiOiJ..."

# Expected: 200 OK with user profile

# Missing token (should return 401)
curl -X GET http://localhost:3000/api/v1/users/profile

# Expected: 401 Unauthorized - Missing Authorization header

# Expired token (should return 401)
curl -X GET http://localhost:3000/api/v1/users/profile \
  -H "Authorization: Bearer <expired_token>"

# Expected: 401 Unauthorized - Token has expired
```

---

## Running Unit Tests

```bash
cd src
npm test -- jwtAuth.test.ts
```

**Expected Output**:

```
✓ validates valid JWT token (15ms)
✓ throws error for missing Authorization header (2ms)
✓ throws error for invalid token format (3ms)
✓ throws error for expired token (5ms)
✓ throws error for invalid signature (10ms)
✓ throws error for wrong issuer (8ms)
✓ caches JWKS keys (5ms)
✓ extracts user claims correctly (3ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Coverage:    95.2% statements, 92.3% branches
```

---

## Running Security Tests

```bash
cd src
npm test -- jwtAuth.security.test.ts
```

**Expected Output**:

```
✓ does not log JWT tokens (10ms)
✓ does not expose sensitive data in errors (5ms)
✓ prevents algorithm downgrade attacks (12ms)
✓ handles key rotation gracefully (20ms)
✓ handles concurrent requests safely (15ms)

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

---

## Running Integration Tests

```bash
cd src
npm test -- jwtAuth.integration.test.ts
```

**Expected Output**:

```
✓ validates real Cognito token end-to-end (150ms)
✓ attaches claims to request context (80ms)
✓ returns correct error responses (50ms)
✓ performs within SLA (<100ms p99) (200ms)

Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

---

## Debugging

### Enable Debug Logging

```bash
export LOG_LEVEL=debug
npm test -- jwtAuth
```

**Debug Output**:

```
[DEBUG] JWT validation started - correlationId: abc123
[DEBUG] JWKS cache hit - kid: xyz789
[DEBUG] Token signature verified successfully
[DEBUG] Claims extracted: { sub: 'user-123', email: 'test@example.com' }
[DEBUG] JWT validation completed - duration: 5ms
```

---

### Common Issues

#### 1. "Invalid token issuer" Error

**Problem**: Token `iss` claim doesn't match expected User Pool

**Solution**: Check `AWS_USER_POOL_ID` matches the User Pool that issued the token

```typescript
// Expected issuer format:
`https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
```

---

#### 2. "Invalid token audience" Error

**Problem**: Token `aud` claim doesn't match App Client ID

**Solution**: Verify `AWS_APP_CLIENT_ID` matches the client that requested the token

---

#### 3. "Unable to validate token" Error

**Problem**: JWKS endpoint unreachable

**Solution**: Check network connectivity and region configuration

```bash
# Test JWKS endpoint manually
curl https://cognito-idp.ap-southeast-2.amazonaws.com/ap-southeast-2_sBj0gLxC1/.well-known/jwks.json
```

---

#### 4. Slow Validation (>100ms)

**Problem**: JWKS cache not working

**Solution**: Check cache configuration and Lambda warm starts

```typescript
// Verify cache is enabled
jwtAuth({
  cacheMaxAge: 36000000, // 10 hours
});
```

---

## Performance Validation

### Measure Validation Latency

```typescript
// src/lib/middy/jwtAuth.test.ts
it('validates within performance SLA', async () => {
  const iterations = 1000;
  const latencies: number[] = [];

  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    await jwtAuth().before(mockRequest);
    const duration = performance.now() - start;
    latencies.push(duration);
  }

  const p99 = latencies.sort()[Math.floor(iterations * 0.99)];

  expect(p99).toBeLessThan(100); // <100ms p99 requirement
});
```

**Expected Result**: p99 < 15ms (cached validation)

---

## Integration with Existing Code

### Update Router to Use Middleware

```typescript
// src/lib/router.ts
import { jwtAuth } from './middy/jwtAuth';

export async function routeRequest(
  request: AppRequest,
  handlers: HandlerRegistry
): Promise<APIGatewayProxyStructuredResultV2> {
  const domain = extractDomain(request.path);

  // Public paths (no JWT required)
  const publicPaths = [
    '/api/v1/auth/signup',
    '/api/v1/auth/forgot-password',
    '/docs',
    '/docs/openapi.json',
  ];

  const isPublic = publicPaths.some((p) => request.path.startsWith(p));

  const handler = handlers[domain];
  if (!handler) {
    return buildResponse(404, { error: `Domain '${domain}' not found` });
  }

  // Apply JWT middleware to protected routes
  const protectedHandler = isPublic ? handler : middy(handler).use(jwtAuth());

  return protectedHandler(request);
}
```

---

### Access Claims in Handler

```typescript
// src/features/users/user.controller.ts
export async function getUserData(request: AppRequest) {
  // Claims are available after middleware validation
  const claims = request.event.requestContext.authorizer.claims;

  logger.info('User request', {
    userId: claims.sub,
    email: claims.email,
    correlationId: request.correlationId,
  });

  // Use claims for business logic
  const userData = await userService.getUserById(claims.sub);

  return buildResponse(200, userData);
}
```

---

## Verification Checklist

After implementation, verify:

- [ ] Middleware applied to all protected endpoints
- [ ] Public endpoints (signup, forgot-password) bypass middleware
- [ ] Valid tokens allow access to protected endpoints
- [ ] Invalid/expired tokens return 401 errors
- [ ] User claims available in all handlers
- [ ] No JWT tokens logged anywhere
- [ ] Performance <100ms p99
- [ ] All tests passing (unit, security, integration)
- [ ] Error messages user-friendly (no sensitive data)
- [ ] JWKS caching working (check CloudWatch metrics)

---

## Next Steps

1. **Review Implementation**: Check generated code in `src/lib/middy/jwtAuth.ts`
2. **Run All Tests**: `npm test` to verify all test suites pass
3. **Deploy to Dev**: Test with real Cognito tokens in development environment
4. **Monitor Performance**: Check CloudWatch metrics for validation latency
5. **Security Audit**: Verify no token logging and error messages safe

---

## Success Criteria

✅ All unit tests pass (>90% coverage)  
✅ All security tests pass  
✅ All integration tests pass  
✅ Performance <100ms p99  
✅ No sensitive data in logs or errors  
✅ Middleware reusable across all endpoints  
✅ Documentation complete and accurate
