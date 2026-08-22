# Backend Specification

> This specification describes the technical conventions and architectural format of the reference backend. It should be used as a structural guideline when creating a new backend, not as a source of business-domain requirements.

## Purpose

This folder documents **how** the reference repository is built — its architecture, layering, naming, request/response conventions, and infrastructure patterns — so that a new, different API project can be created following the same technical format.

## What Repository Was Analyzed

A Node.js / Express 5 / TypeScript REST API (an e-commerce-style application) using:

- Prisma 7 ORM with driver adapters over PostgreSQL
- Redis caching (`ioredis`) and BullMQ background workers
- Cookie-based JWT authentication
- `express-validator` for input validation

The business domain of the analyzed repository is irrelevant here. All examples in this spec use generic placeholders (`{resource}`, `Entity`, etc.). Where the original code is shown, it only illustrates an architectural pattern.

## What This Spec Represents

| Document | Covers |
|---|---|
| [architecture.md](./architecture.md) | Layer flow: route → middleware → controller → service → database |
| [project-structure.md](./project-structure.md) | Directory organization and the role of each folder |
| [coding-conventions.md](./coding-conventions.md) | Naming, exports, typing, formatting, module boundaries |
| [api-conventions.md](./api-conventions.md) | URL structure, versioning, HTTP methods, pagination patterns |
| [request-validation.md](./request-validation.md) | express-validator usage pattern |
| [response-format.md](./response-format.md) | JSON envelope, status codes, pagination metadata |
| [error-handling.md](./error-handling.md) | `createError` factory, error codes, global error middleware |
| [authentication-authorization.md](./authentication-authorization.md) | JWT cookie auth, token rotation, role middleware mechanism |
| [database.md](./database.md) | Prisma schema conventions, migrations, data access style |
| [configuration.md](./configuration.md) | Environment variables and configuration loading |
| [middleware.md](./middleware.md) | Global and per-route middleware pipeline |
| [services.md](./services.md) | Service-layer responsibilities and patterns |
| [repositories.md](./repositories.md) | Data-access reality of the repo (no dedicated repository layer) |
| [testing.md](./testing.md) | Actual testing state (no tests exist) |
| [development-rules.md](./development-rules.md) | Rules for an AI developer building on this spec |

## How to Use This Spec (For an AI)

1. Treat this spec as the **structural blueprint**: reproduce the architecture, file organization, naming, and request/response/error conventions.
2. Replace every business entity from the reference repository with the entities required by the new project. Do not carry over products, posts, orders, or any e-commerce concept unless the new requirements ask for them.
3. Do not "improve" the documented conventions silently. If the spec says controllers contain orchestration logic, follow that; do not introduce a different architecture without an explicit reason.
4. Decide domain-specific details (entities, roles, permissions, endpoints, validation rules) from the new project's requirements — this spec deliberately leaves them open.
5. Never copy credentials or `.env` values; generate fresh secrets for the new project.

## Generic vs Project-Decided Parts

**Generic — copy these as-is:**

- Layered flow and directory layout (`routes/v1`, `controllers`, `services`, `middlewares`, `utils`, `config`)
- Controller-as-array pattern: `[...express-validator chains, asyncHandler]`
- `createError(message, status, code)` + central error-code map + terminal error middleware
- Response envelope `{ message, ...payload }` and pagination metadata style (offset & cursor)
- Prisma client instantiation with driver adapter and generated-client output location
- Redis cache-aside helper (`getOrSetCache`) and BullMQ queue/worker split
- Auth middleware chain (`maintenance → auth → authorise`) and role-check factory signature
- File naming and export conventions

**Decide based on the new project's requirements:**

- Domain entities, models, relations, enums
- Concrete routes/endpoints and their grouping (public vs admin)
- Validation rules per endpoint
- Actual roles/permissions values (the mechanism is documented; the role names are project-specific)
- Which background jobs/caches are needed
- Locales to support (reference uses `en` and `mm`)
