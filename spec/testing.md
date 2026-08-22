# Testing

## Actual State: No Tests Exist

The reference repository contains **no tests**:

- No `test/` or `__tests__/` directory.
- No `*.test.ts` / `*.spec.ts` files anywhere in the source tree.
- `package.json` defines `"test": "jest"` (via the `jest-config` dependency) and `tsconfig.json` includes `"test/**/*.ts"`, but both are **placeholders with no corresponding test files**.

No test framework configuration, fixtures, factories for tests, or CI pipeline exist in the repository. (`@faker-js/faker` is present but is used by the database seeder, not tests.)

## Instructions

- **Do not create tests as part of following this spec** unless the new project's requirements explicitly ask for them.
- If tests are required later, the groundwork already in place suggests: Jest as the runner and a top-level `test/` directory matching the existing tsconfig include. Everything beyond that would be a new decision, not a convention inherited from this repository.

## Related Quality Practices That Do Exist

- Manual verification via the health endpoint pattern (`routes/v1/health.ts` + `healthController`) and an ad-hoc playground script (`src/script.ts`) for exercising database calls.
- A seeder (`prisma/seed.ts`) producing deterministic hashed demo data for local development.
