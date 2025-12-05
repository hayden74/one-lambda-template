# Tasks for test-add-contract-and-security-test-patterns

## Task List

- [ ] T001 Create `authController.contract.test.ts` next to `authController.ts` (colocated, empty placeholder)
- [ ] T002 Create `authController.security.test.ts` next to `authController.ts` (colocated, empty placeholder)
- [ ] T003 Create `cognitoService.contract.test.ts` next to `cognitoService.ts` (colocated, empty placeholder)
- [ ] T004 Create `cognitoService.security.test.ts` next to `cognitoService.ts` (colocated, empty placeholder)
- [ ] T005 Create `validators.contract.test.ts` next to `validators.ts` (colocated, empty placeholder)
- [ ] T006 Create `validators.security.test.ts` next to `validators.ts` (colocated, empty placeholder)
- [ ] T007 Add minimal valid `describe`/`it` blocks to each new test file to ensure Vitest detects them
- [ ] T008 Update documentation to reference new test file patterns and naming conventions
- [ ] T009 Run `npm test` and verify Vitest detects all new test files

## Parallel Execution Guidance

- Tasks T001–T006 can be done in parallel ([P])
- T007 depends on T001–T006
- T008 and T009 can be done in parallel after T007

## Dependency Notes

- All new test files must be colocated with their respective source files in `src/features/auth/`
- Each test file must follow the `.contract.test.ts` and `.security.test.ts` naming conventions
- Minimal valid test code is required for Vitest to recognize the files

---

- [ ] All tasks above completed
