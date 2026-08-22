# Coding Conventions

Conventions observed in the reference repository. Document what is actually done, including quirks.

## Language & Compiler

- TypeScript with `"strict": true` and `noImplicitAny`, but the codebase **liberally uses `any`** (service payloads, `req.user`, error objects) and **non-null assertions (`!`)** after guard checks.
- Target `ESNext`, module `commonjs`, `moduleResolution: nodenext`, `esModuleInterop`, `skipLibCheck`.
- Build output goes to `dist/` via `tsc -p .`; dev runs through `nodemon`/`tsx`.
- No runtime type validation beyond express-validator; no schema-inferred static types for request bodies.

## File Naming

- **camelCase** for all TS files: `postController.ts`, `authService.ts`, `rateLimiter.ts`, `uploadFile.ts`.
- Suffix encodes role:
  | Role | Suffix | Example |
  |---|---|---|
  | Route handler group | `Controller` | `productController.ts` |
  | Data access | `Service` | `postService.ts` |
  | Middleware | none / descriptive | `auth.ts`, `maintenance.ts` |
  | Helper | descriptive noun/verb | `error.ts`, `cache.ts`, `generate.ts` |
  | Queue producer | `Queue` | `imageQueue.ts` |
  | Worker consumer | `Worker` | `cacheWorker.ts` |
- Router files: `index.ts` per folder plus area names (`admin/index.ts`, `api/index.ts`, `auth.ts`, `health.ts`).

## Folder Naming

- Lowercase: `controllers`, `services`, `middlewares`, `utils`, `jobs`, `lib`, `locales`, `config`.
- Plural for collections of files of the same kind; singular `jobs`, `lib`, `config`.
- Audience subfolders inside controllers/routes: `admin/`, `api/`.

## Identifiers

- Variables/functions: **camelCase** (`getPostsByPagination`, `cacheKey`, `removeFiles`).
- Handler export names: verb-first camelCase matching the use case (`createPost`, `updateProduct`, `getPostsByPagination`, `toggleFavourite`, `healthCheck`).
- Prisma models/enums: PascalCase (schema-level concern; see [database.md](./database.md)).
- Constants: exported `const` objects in lowerCamelCase container names — e.g. `errorCode` object with camelCase keys mapping to `Error_Xxx` string values. No SCREAMING_SNAKE_CASE convention.
- Interfaces: PascalCase; `CustomRequest extends Request { userId?: number }` is **redeclared locally in each file that needs it** rather than imported from a shared types module.

## Exports & Imports

- **Named exports** everywhere via `export const ...`; arrow-function style.
- Default exports only for: routers (`export default router`) and multer upload middleware + BullMQ queue modules.
- Imports use **relative paths** within `src` (`../../services/postService`). No path aliases.
- Import order observed (not enforced by tooling): external packages first, then `config/errorCode`, then utils, then services, then jobs/queues. No auto-formatter/import-sorter configured.

## Functions

- Async/await throughout; promise chains avoided.
- Errors are either `next(createError(...))` or thrown from guard helpers; no async wrapper utilities.
- Guard-clause style: validate → fetch → check → mutate → respond.
- Numeric coercion from strings done inline with unary `+` (`+page`, `+productId`).

## Validation Chains

- Declared as leading elements of the controller array with an inline default message as second argument: `body("field", "Field is required.").trim().notEmpty().escape()`. See [request-validation.md](./request-validation.md).

## Comments & Dead Code

- Comments are sparse and informal.
- **Commented-out code blocks are left in place** across the codebase (alternative implementations, experiments). This is normal in this repository; new code may follow suit but should not accumulate excessively.

## Formatting

- Double quotes predominant; semicolons used; 2-space indentation.
- No Prettier/ESLint configuration exists; formatting is manual and slightly inconsistent between files (e.g., spacing around braces in some service files).

## Response & Error Style

- Handlers end with `res.status(xxx).json({ message: "...", ...payload })` — see [response-format.md](./response-format.md).
- All errors funnel to one terminal middleware — see [error-handling.md](./error-handling.md).

## Logging

- `console.log` / `console.error` only (including cache-hit/miss markers); HTTP request logging via `morgan("dev")`. No structured logger library.
