# Quickstart Guide: GET /users/me Endpoint

**Feature**: feat-users-me-endpoint  
**Date**: 2025-11-19  
**Purpose**: Manual testing and validation steps for the GET /api/v1/users/me endpoint

---

## Prerequisites

Before testing, ensure you have:

1. ✅ **AWS SAM CLI** installed (`sam --version`)
2. ✅ **Local DynamoDB** running (via Docker or SAM local)
3. ✅ **Valid JWT token** from Cognito (via signup/login)
4. ✅ **Test user created** in DynamoDB Users table
5. ✅ **curl or Postman** for making HTTP requests

---

## Step 1: Start Local Development Environment

### Option A: Using SAM Local

```bash
# Start API Gateway + Lambda locally
sam local start-api --port 3000 --env-vars env/test.env

# Expected output:
# Mounting handleUsers at http://127.0.0.1:3000/api/v1/users/{proxy+} [GET]
# ...
```

### Option B: Using npm scripts

```bash
# From project root
npm run dev

# Or from src/ directory
cd src
npm run dev
```

---

## Step 2: Create a Test User

### Option 1: Via signup endpoint

```bash
# Sign up a new user
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test-user@example.com",
    "password": "TestPass123!",
    "name": "Test User"
  }'

# Expected response:
# {
#   "message": "User signed up successfully",
#   "userId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
# }
```

### Option 2: Manually insert into DynamoDB

```bash
# Using AWS CLI
aws dynamodb put-item \
  --table-name cogira-backend-Users \
  --item '{
    "id": {"S": "test-user-123"},
    "email": {"S": "test@example.com"},
    "name": {"S": "Test User"},
    "userPoolId": {"S": "us-east-1_TEST123"},
    "status": {"S": "active"},
    "emailVerified": {"BOOL": true},
    "createdAt": {"S": "2024-01-20T10:00:00.000Z"},
    "updatedAt": {"S": "2024-01-20T10:00:00.000Z"}
  }' \
  --endpoint-url http://localhost:8000
```

---

## Step 3: Obtain JWT Token

### Option A: Login via auth endpoint

```bash
# Login with credentials
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test-user@example.com",
    "password": "TestPass123!"
  }'

# Expected response:
# {
#   "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "idToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "refreshToken": "...",
#   "expiresIn": 3600
# }

# COPY the accessToken value
```

### Option B: Use mock JWT (for local testing only)

```bash
# For local development, use a mock JWT with test user ID
export JWT_TOKEN="mock-jwt-test-user-123"

# Note: Configure JWT middleware to accept mock tokens in test.env
```

---

## Step 4: Test Success Path (200 OK)

### Test 4.1: Valid JWT, Active User

```bash
# Set your JWT token
export JWT_TOKEN="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."

# Make GET request
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n" \
  -v

# Expected response (200 OK):
# {
#   "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
#   "email": "test-user@example.com",
#   "name": "Test User",
#   "emailVerified": true,
#   "createdAt": "2024-01-20T10:00:00.000Z",
#   "updatedAt": "2024-01-20T10:00:00.000Z",
#   "lastLoginAt": "2024-01-20T15:30:00.000Z"
# }
#
# HTTP Status: 200
```

**✅ Validation Checklist**:

- [ ] Status code is 200
- [ ] Response includes `id`, `email`, `name` fields
- [ ] Response includes `emailVerified`, `createdAt`, `updatedAt`
- [ ] Response MAY include `lastLoginAt` (optional)
- [ ] Response does NOT include `status` or `userPoolId` (sensitive fields)
- [ ] CORS headers present (`Access-Control-Allow-Origin: *`)
- [ ] Response time < 200ms (check `-w` output)

---

## Step 5: Test Error Paths

### Test 5.1: Unauthorized - No JWT (401)

```bash
# Request without Authorization header
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (401):
# {
#   "error": "Unauthorized"
# }
#
# HTTP Status: 401
```

**✅ Validation**:

- [ ] Status code is 401
- [ ] Error message is "Unauthorized"
- [ ] No user data in response

---

### Test 5.2: Unauthorized - Invalid JWT (401)

```bash
# Request with invalid JWT
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer invalid-token-12345" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (401):
# {
#   "error": "Unauthorized"
# }
#
# HTTP Status: 401
```

**✅ Validation**:

- [ ] Status code is 401
- [ ] JWT middleware rejects invalid signature
- [ ] Error logged with correlation ID

---

### Test 5.3: Forbidden - Inactive Account (403)

```bash
# Step 1: Update user status to 'inactive'
aws dynamodb update-item \
  --table-name cogira-backend-Users \
  --key '{"id": {"S": "test-user-123"}}' \
  --update-expression "SET #status = :inactive" \
  --expression-attribute-names '{"#status": "status"}' \
  --expression-attribute-values '{":inactive": {"S": "inactive"}}' \
  --endpoint-url http://localhost:8000

# Step 2: Try to access profile
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (403):
# {
#   "error": "Account inactive"
# }
#
# HTTP Status: 403
```

**✅ Validation**:

- [ ] Status code is 403
- [ ] Error message is "Account inactive"
- [ ] No user data in response
- [ ] Error logged with user ID

---

### Test 5.4: Not Found - User Doesn't Exist (404)

```bash
# Step 1: Get JWT with valid signature but non-existent user ID
# (Use a JWT from a deleted user or create a JWT with fake user ID)

# Step 2: Make request
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN_DELETED_USER" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (404):
# {
#   "error": "User not found"
# }
#
# HTTP Status: 404
```

**✅ Validation**:

- [ ] Status code is 404
- [ ] Error message is "User not found"
- [ ] Error logged with user ID

---

### Test 5.5: Internal Error - DynamoDB Unavailable (500)

```bash
# Step 1: Stop DynamoDB (simulate unavailability)
docker stop dynamodb-local
# OR
# Stop SAM local DynamoDB

# Step 2: Make request
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (500):
# {
#   "error": "Internal server error"
# }
#
# HTTP Status: 500

# Step 3: Restart DynamoDB
docker start dynamodb-local
```

**✅ Validation**:

- [ ] Status code is 500
- [ ] Error message is "Internal server error" (safe, no details)
- [ ] Error logged with stack trace
- [ ] No sensitive data in response

---

## Step 6: Verify lastLoginAt Update

### Test 6.1: Check Timestamp Updates

```bash
# Make 2 requests with a 2-second delay
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  | jq '.lastLoginAt'

# Output: "2024-01-20T15:30:00.000Z"

# Wait 2 seconds
sleep 2

# Make second request
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  | jq '.lastLoginAt'

# Output: "2024-01-20T15:30:02.000Z" (updated timestamp)
```

**✅ Validation**:

- [ ] lastLoginAt is updated on each request
- [ ] Timestamp reflects current time (within 1 second)
- [ ] Response is NOT delayed (fire-and-forget pattern)

---

### Test 6.2: Verify Async Update (Fire-and-Forget)

```bash
# Step 1: Clear DynamoDB logs
# (Or note current log position)

# Step 2: Make request and measure response time
time curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  > /dev/null

# Output: real 0m0.090s (should be <200ms)

# Step 3: Check DynamoDB for updated timestamp
aws dynamodb get-item \
  --table-name cogira-backend-Users \
  --key '{"id": {"S": "test-user-123"}}' \
  --endpoint-url http://localhost:8000 \
  | jq '.Item.lastLoginAt.S'

# Output: "2024-01-20T15:30:02.000Z" (updated)

# Step 4: Check Lambda logs for async update
sam logs -n HandleUsers --tail

# Expected log:
# [INFO] lastLoginAt updated successfully { userId: "test-user-123" }
```

**✅ Validation**:

- [ ] Response time < 200ms (update doesn't block)
- [ ] lastLoginAt updated in DynamoDB (eventual consistency)
- [ ] No errors logged for successful update

---

### Test 6.3: Verify Update Failure Doesn't Block Response

```bash
# Step 1: Simulate DynamoDB update failure
# (Modify usersRepo.update to throw error OR remove write permissions)

# Step 2: Make request
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -w "\n\nHTTP Status: %{http_code}\n"

# Expected response (200 OK):
# {
#   "id": "test-user-123",
#   "email": "test@example.com",
#   ...
# }
#
# HTTP Status: 200 (success, despite update failure)

# Step 3: Check logs for error
sam logs -n HandleUsers --tail

# Expected log:
# [ERROR] Failed to update lastLoginAt {
#   userId: "test-user-123",
#   error: "DynamoDB throttling error",
#   correlationId: "abc123"
# }
```

**✅ Validation**:

- [ ] Status code is 200 (user still gets profile)
- [ ] Update failure is logged as error
- [ ] Response NOT delayed or blocked
- [ ] User experience not affected

---

## Step 7: Performance Testing

### Test 7.1: Response Time (P95 < 200ms)

```bash
# Run 100 requests and measure p95
for i in {1..100}; do
  curl -X GET http://localhost:3000/api/v1/users/me \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -w "%{time_total}\n" \
    -o /dev/null \
    -s
done | sort -n | awk 'NR==95 {print "P95: " $1 "s"}'

# Expected output:
# P95: 0.180s (180ms, within 200ms target)
```

**✅ Validation**:

- [ ] P95 latency < 200ms
- [ ] No requests exceed 500ms
- [ ] Consistent performance across requests

---

### Test 7.2: Concurrent Requests

```bash
# Run 10 concurrent requests
seq 1 10 | xargs -n1 -P10 bash -c '
  curl -X GET http://localhost:3000/api/v1/users/me \
    -H "Authorization: Bearer '$JWT_TOKEN'" \
    -H "Content-Type: application/json" \
    -w "\nTime: %{time_total}s\n" \
    -s
'

# Expected: All requests succeed with 200 OK
```

**✅ Validation**:

- [ ] All 10 requests return 200
- [ ] No throttling errors
- [ ] Response times consistent

---

## Step 8: Integration Testing

### Test 8.1: Full User Journey

```bash
# 1. Sign up
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "journey-test@example.com",
    "password": "TestPass123!",
    "name": "Journey Test"
  }'

# 2. Login (get JWT)
JWT_TOKEN=$(curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "journey-test@example.com",
    "password": "TestPass123!"
  }' | jq -r '.accessToken')

# 3. Fetch profile (first time, no lastLoginAt)
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  | jq '.'

# Expected: lastLoginAt is null or undefined

# 4. Wait 2 seconds
sleep 2

# 5. Fetch profile again (lastLoginAt should be set)
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  | jq '.lastLoginAt'

# Expected: "2024-01-20T15:35:00.000Z" (current timestamp)
```

**✅ Validation**:

- [ ] Signup successful
- [ ] Login returns JWT
- [ ] First /me request succeeds
- [ ] lastLoginAt updated on subsequent requests
- [ ] Complete flow works end-to-end

---

## Step 9: Security Testing

### Test 9.1: Sensitive Fields Not Exposed

```bash
# Make request and check response
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  | jq 'keys'

# Expected output:
# [
#   "id",
#   "email",
#   "name",
#   "emailVerified",
#   "createdAt",
#   "updatedAt",
#   "lastLoginAt"
# ]
#
# Should NOT include: "status", "userPoolId"
```

**✅ Validation**:

- [ ] Response does NOT include "status"
- [ ] Response does NOT include "userPoolId"
- [ ] Only public fields present

---

### Test 9.2: Cannot Access Other Users' Profiles

```bash
# Step 1: Create second user
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user2@example.com",
    "password": "TestPass123!",
    "name": "User Two"
  }'

# Step 2: Login as first user
JWT_TOKEN_USER1=$(curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "journey-test@example.com",
    "password": "TestPass123!"
  }' | jq -r '.accessToken')

# Step 3: Try to access /me with User1's JWT
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $JWT_TOKEN_USER1" \
  -H "Content-Type: application/json" \
  | jq '.email'

# Expected: "journey-test@example.com" (User1's email, NOT User2's)
```

**✅ Validation**:

- [ ] User can only access their own profile
- [ ] User ID extracted from JWT (not path parameter)
- [ ] No way to access other users' data

---

## Step 10: Monitoring and Logging

### Test 10.1: Check CloudWatch Logs

```bash
# View Lambda logs
sam logs -n HandleUsers --tail --start-time '5min ago'

# Expected logs:
# [INFO] Users request received { path: "/api/v1/users/me", method: "GET", correlationId: "abc123" }
# [INFO] User profile fetched successfully { userId: "test-user-123", correlationId: "abc123" }
# [INFO] lastLoginAt updated successfully { userId: "test-user-123", correlationId: "abc123" }
```

**✅ Validation**:

- [ ] All requests logged with correlation ID
- [ ] User ID logged for authenticated requests
- [ ] No sensitive data in logs (no passwords, tokens)
- [ ] Errors logged with stack traces

---

## Troubleshooting

### Issue 1: 401 Unauthorized (Valid JWT)

**Symptoms**: Valid JWT returns 401

**Possible Causes**:

- JWT middleware not configured correctly
- `request.user` not attached by middleware
- JWT secret mismatch

**Fix**:

```bash
# Check JWT middleware configuration in test.env
cat env/test.env | grep JWT

# Verify JWT signature
echo $JWT_TOKEN | cut -d. -f2 | base64 -d | jq '.'
```

---

### Issue 2: 500 Internal Server Error

**Symptoms**: All requests return 500

**Possible Causes**:

- DynamoDB table doesn't exist
- DynamoDB connection failed
- usersRepo not initialized

**Fix**:

```bash
# Check DynamoDB is running
docker ps | grep dynamodb

# Verify table exists
aws dynamodb list-tables --endpoint-url http://localhost:8000

# Check SAM logs
sam logs -n HandleUsers --tail
```

---

### Issue 3: lastLoginAt Not Updating

**Symptoms**: lastLoginAt stays the same across requests

**Possible Causes**:

- Async update failing silently
- DynamoDB write permissions missing
- Update logic not executed

**Fix**:

```bash
# Check logs for update errors
sam logs -n HandleUsers --tail | grep "Failed to update lastLoginAt"

# Manually verify DynamoDB write works
aws dynamodb update-item \
  --table-name cogira-backend-Users \
  --key '{"id": {"S": "test-user-123"}}' \
  --update-expression "SET lastLoginAt = :now" \
  --expression-attribute-values '{":now": {"S": "'$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")'"}}' \
  --endpoint-url http://localhost:8000
```

---

### Issue 4: Response Time > 200ms

**Symptoms**: P95 latency exceeds 200ms

**Possible Causes**:

- DynamoDB read latency high
- Lambda cold start
- Awaiting async update (fire-and-forget not working)

**Fix**:

```bash
# Check if async update is blocking
# Add debug logs to measure timing

# Verify DynamoDB latency
aws dynamodb get-item \
  --table-name cogira-backend-Users \
  --key '{"id": {"S": "test-user-123"}}' \
  --endpoint-url http://localhost:8000 \
  --no-paginate \
  --debug 2>&1 | grep "Total time"
```

---

## Success Criteria

### Functional Requirements

- ✅ GET /api/v1/users/me returns 200 with UserProfile
- ✅ Unauthorized requests return 401
- ✅ Inactive accounts return 403
- ✅ Non-existent users return 404
- ✅ DynamoDB errors return 500
- ✅ lastLoginAt updated on each request
- ✅ Sensitive fields (status, userPoolId) excluded

### Non-Functional Requirements

- ✅ P95 response time < 200ms
- ✅ Async update doesn't block response
- ✅ Test coverage > 90%
- ✅ CORS headers present
- ✅ Correlation IDs in logs
- ✅ Safe error messages (no internal details)

---

## Next Steps

After manual validation:

1. **Run Unit Tests**:

   ```bash
   cd src
   npm test users.controller.test.ts
   ```

2. **Run Integration Tests**:

   ```bash
   npm run test:integration
   ```

3. **Run Contract Tests**:

   ```bash
   npm run test:contract
   ```

4. **Update Documentation**:

   - Add /users/me to OpenAPI spec
   - Update ARCHITECTURE.md

5. **Deploy to Staging**:
   ```bash
   sam deploy --config-env staging
   ```

---

_Quickstart completed: 2025-11-19_
