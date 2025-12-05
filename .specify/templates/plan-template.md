<!--
Copyright (c) Github Speckit
MIT License
-->

# Implementation Plan: [FEATURE]

**Branch**: `[feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[feature-name]/spec.md`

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

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

**Language/Version**: [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]  
**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]  
**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]  
**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]  
**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]
**Project Type**: [single/web/mobile - determines source structure]  
**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]  
**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]  
**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

[Gates determined based on constitution file]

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

### 1.1 Feature Structure Planning

**Determine feature components based on operations:**

**Read-only features (GET endpoints only)**:

```
{domain}.types.ts       # TypeScript types
{domain}.service.ts     # Business logic, transformations
{domain}.openapi.ts     # OpenAPI fragment (if new/modified endpoints)
{domain}.controller.ts  # Request handling
```

**Write features (POST/PUT/PATCH endpoints)**:

```
{domain}.types.ts       # TypeScript types
{domain}.service.ts     # Business logic, transformations
{domain}.openapi.ts     # OpenAPI fragment (if new/modified endpoints)
validators.ts           # AJV schemas for request validation (REQUIRED)
{domain}.controller.ts  # Request handling
```

**Complex features (multiple repositories/integrations)**:

```
{domain}.types.ts       # TypeScript types
{domain}.service.ts     # Business logic orchestration
{domain}.repository.ts  # Domain-specific data access (if needed)
{domain}.openapi.ts     # OpenAPI fragment (if new/modified endpoints)
validators.ts           # AJV schemas (if write operations)
{domain}.controller.ts  # Request handling
```

**Internal refactoring (no endpoint changes)**:

```
{domain}.types.ts       # TypeScript types (if type changes)
{domain}.service.ts     # Business logic updates
{domain}.repository.ts  # Data access changes (if needed)
# NO openapi.ts - API contract unchanged
# NO validators.ts - unless validation rules change
```

### 1.2 Service Layer Design

**For each feature, document in plan.md:**

**Service responsibilities:**

- What business logic needs to execute?
- What transformations are needed (DB entity → domain model)?
- What repository methods are called?
- What computed fields or aggregations?

**Service methods (standard CRUD):**

```typescript
// Read operations
get{Entity}ById(id: string): Promise<Entity | null>
list{Entities}(options?: ListOptions): Promise<{Entity}ListResult>

// Write operations
create{Entity}(data: New{Entity}): Promise<Entity>
update{Entity}(id: string, data: Partial<New{Entity}>): Promise<Entity | null>
delete{Entity}(id: string): Promise<void>
```

**Data transformations:**

- Define how DB entities map to domain models
- Document computed fields (e.g., fullName from firstName + lastName)
- Specify field exclusions (e.g., entityType, sensitive data)
- Example: `const { entityType, ...user } = dbItem; return user;`

### 1.3 Validator Design (for write operations)

**For each POST/PUT/PATCH endpoint, document:**

**Request body structure:**

```typescript
type CreateUserBody = {
  firstName: string;
  lastName: string;
  email: string;
};

type UpdateUserBody = Partial<CreateUserBody>;
```

**Validation rules:**

- Field types and formats (string, number, email, etc.)
- Length constraints (minLength, maxLength for DoS prevention)
- Pattern constraints (regex for XSS prevention: no `<script>` tags)
- Required vs optional fields
- Additional properties policy (`additionalProperties: false`)

**Example validator planning:**

```
POST /users - CreateUserBody
  - firstName: string, 1-100 chars, no script tags, REQUIRED
  - lastName: string, 1-100 chars, no script tags, REQUIRED
  - email: string, valid email format, max 255 chars, REQUIRED
  - additionalProperties: false (reject unknown fields)

PATCH /users/{id} - UpdateUserBody
  - All fields optional (Partial)
  - Same validation rules as POST
  - minProperties: 1 (at least one field required)
```

### 1.4 Error Handling Strategy

**Document error conditions and AppError methods:**

| Condition                 | AppError Method           | HTTP Status | Example                                                       |
| ------------------------- | ------------------------- | ----------- | ------------------------------------------------------------- |
| Missing required field    | `AppError.badRequest()`   | 400         | `throw AppError.badRequest('Missing required field: email')`  |
| Invalid format/validation | `AppError.badRequest()`   | 400         | `throw AppError.badRequest('Invalid body', validationErrors)` |
| Invalid ID parameter      | `AppError.badRequest()`   | 400         | `throw AppError.badRequest('Invalid id parameter')`           |
| Not authenticated         | `AppError.unauthorized()` | 401         | `throw AppError.unauthorized('Missing JWT token')`            |
| Insufficient permissions  | `AppError.forbidden()`    | 403         | `throw AppError.forbidden('Account inactive')`                |
| Resource not found        | `AppError.notFound()`     | 404         | `throw AppError.notFound('User not found', { id })`           |
| Database/system error     | Re-throw original         | 500         | Let global error handler catch                                |

**Controller error pattern (MUST):**

```typescript
// ✅ Use throw AppError.*
if (!user) throw AppError.notFound('User not found', { id });

// ❌ Don't use buildResponse for errors
if (!user) return buildResponse(404, { error: 'Not found' });
```

### 1.5 Data Model & Contracts

1. **Extract entities from feature spec** → `data-model.md`:

   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:

   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`

2b. **Create OpenAPI fragment** (ONLY if adding/modifying endpoints):

**Create fragment when:**

- ✅ New HTTP endpoints (any method: GET, POST, PUT, PATCH, DELETE)
- ✅ Modifying endpoint path (e.g., `/users` → `/users/v2`)
- ✅ Changing request/response schema (new fields, removed fields, type changes)
- ✅ Adding/removing query parameters or path parameters
- ✅ Changing authentication requirements

**Skip fragment when:**

- ❌ Internal service refactoring (same API contract)
- ❌ Repository/database changes (no API impact)
- ❌ Business logic updates (same input/output)
- ❌ Performance optimizations (no contract change)
- ❌ Bug fixes that don't alter API behavior

**Fragment requirements:**

- Create `{domain}.openapi.ts` in feature folder
- Export `{domain}OpenApiFragment` object
- Define `paths` with all new/modified endpoints
- Define `components.schemas` for types
- Add `security: [{ bearerAuth: [] }]` for protected endpoints
- Update `src/docs/openapi.ts` to import and merge fragment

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

**Output**:

- service-design.md section in plan.md (service methods, transformations)
- validator-design.md section in plan.md (validation rules, schemas)
- error-handling.md section in plan.md (error conditions table)
- data-model.md (entities, relationships)
- /contracts/\* (OpenAPI/GraphQL schemas)
- failing tests (contract, integration)
- quickstart.md (test scenarios)
- agent-specific file (updated context)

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

- [ ] Phase 0: Research complete (/plan command)
- [ ] Phase 1: Design complete (/plan command)
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:

- [ ] Initial Constitution Check: PASS
- [ ] Post-Design Constitution Check: PASS
- [ ] All NEEDS CLARIFICATION resolved
- [ ] Complexity deviations documented

---

_Based on Constitution v2.1.1 - See `/memory/constitution.md`_
