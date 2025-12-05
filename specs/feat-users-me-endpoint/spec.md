<!--
Copyright (c) Github Speckit
Modified by Trentin Barnard, 2025
MIT License
-->

# Feature Specification: GET /users/me Endpoint

**Feature Branch**: `feat/users-me-endpoint`  
**Created**: 2025-11-19  
**Status**: Draft  
**Input**: User description: "Implement GET /api/v1/users/me endpoint to fetch the authenticated user's profile with JWT validation, proper status codes (200/401/403/404), automatic last login timestamp updates, and comprehensive test coverage (>90%)."

## User Scenarios & Testing _(mandatory)_

### Primary User Story

As an authenticated user, I want to retrieve my own profile information so that I can view my account details, verify my email status, and see when I last logged in.

### Acceptance Criteria

- **AC-001**: **Given** an authenticated user with valid JWT, **When** they request GET /api/v1/users/me, **Then** the system returns their profile with 200 OK status
- **AC-002**: **Given** an authenticated user, **When** they successfully retrieve their profile, **Then** the system automatically updates their lastLoginAt timestamp
- **AC-003**: **Given** an authenticated user, **When** the profile response is returned, **Then** it excludes sensitive internal fields (status, userPoolId)
- **AC-004**: **Given** a request without authentication token, **When** GET /api/v1/users/me is called, **Then** the system returns 401 Unauthorized
- **AC-005**: **Given** an authenticated user with inactive account, **When** they request their profile, **Then** the system returns 403 Forbidden
- **AC-006**: **Given** an authenticated user whose record doesn't exist in database, **When** they request their profile, **Then** the system returns 404 Not Found

### Edge Cases

- **EC-001**: What happens when JWT is valid but user ID doesn't exist in DynamoDB?

  - System should return 404 Not Found
  - Log the missing user scenario for investigation
  - Don't expose internal error details

- **EC-002**: What happens when DynamoDB is temporarily unavailable?

  - System should return 503 Service Unavailable
  - Log the error with correlation ID
  - Retry logic should be handled by AWS SDK

- **EC-003**: What happens when user account status is inactive?

  - System should return 403 Forbidden
  - Include appropriate error message
  - Don't allow profile access for inactive accounts

- **EC-004**: What happens when lastLoginAt update fails?
  - Continue with successful profile response (non-blocking update)
  - Log the update failure
  - User should not see the failure

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST provide GET /api/v1/users/me endpoint
- **FR-002**: System MUST validate JWT authentication token for all requests
- **FR-003**: System MUST extract user ID from JWT claims (not request parameters)
- **FR-004**: System MUST fetch user record from DynamoDB using user ID
- **FR-005**: System MUST return 401 Unauthorized if JWT is missing or invalid
- **FR-006**: System MUST return 403 Forbidden if user account status is 'inactive'
- **FR-007**: System MUST return 404 Not Found if user record doesn't exist
- **FR-008**: System MUST return 200 OK with UserProfile data for successful requests
- **FR-009**: System MUST update lastLoginAt timestamp on each successful request (non-blocking)
- **FR-010**: System MUST return only public profile fields (UserProfile interface)
- **FR-011**: System MUST exclude sensitive fields (status, userPoolId) from response
- **FR-012**: System MUST log all operations with correlation ID
- **FR-013**: System MUST handle errors gracefully with appropriate error messages

### Non-Functional Requirements

- **NFR-001**: Test coverage MUST exceed 90% for all endpoint code
- **NFR-002**: Response time MUST be under 200ms p95 for successful requests
- **NFR-003**: All error scenarios MUST be tested (401, 403, 404, 503)
- **NFR-004**: Endpoint MUST follow existing architectural patterns
- **NFR-005**: Code MUST include comprehensive JSDoc documentation
- **NFR-006**: Endpoint MUST integrate with existing JWT authentication middleware
- **NFR-007**: lastLoginAt update MUST not block the response (fire-and-forget pattern)

### Key Entities

- **UserProfile**: Public-facing user profile data returned by the endpoint. Includes: id, email, name, emailVerified, createdAt, updatedAt, lastLoginAt. Excludes sensitive fields like status and userPoolId.

- **AppRequest**: Request object with authenticated user context. Contains JWT claims including user ID (sub), request metadata, and correlation ID.

- **AuthenticatedUser**: User context extracted from JWT token. Contains user ID and authentication metadata used to fetch the full profile.

---

## Review & Acceptance Checklist

_GATE: Automated checks run during main() execution_

### Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

### Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

### Dependencies

- **JWT Authentication Middleware**: Requires feat-cognito-jwt-auth-middleware (already implemented)
- **User Data Layer**: Requires feat-user-data-layer-model-repository (already implemented with DynamoDB Toolbox)
- **User Model**: Requires UserProfile interface from src/models/user.ts
- **UsersRepository**: Requires getById() and update() methods from src/data/usersRepo.ts
- **Router**: Requires route registration in src/lib/router.ts

### Assumptions

- JWT authentication middleware is already configured and working
- User records exist in DynamoDB for all authenticated Cognito users
- UserProfile interface correctly excludes sensitive fields
- UsersRepository provides necessary CRUD operations
- lastLoginAt update can be asynchronous (fire-and-forget)
- Correlation IDs are available from request context

---

## Execution Status

_Updated by main() during processing_

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked (none)
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed

---
