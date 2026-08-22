# Development Rules

Rules for an AI developer building a new backend from this specification.

## Architecture

1. Follow the layered flow exactly: route → middleware → controller (validators + handler) → service → Prisma → database. Do not add or remove layers.
2. Keep business logic and use-case orchestration in **controllers**; keep services as thin Prisma-wrapping data access. Do not relocate logic between layers.
3. Do not introduce a repository layer, DI container, or service abstraction that the reference architecture does not have, unless the new project's requirements explicitly demand it.
4. Background work goes through BullMQ queues (`jobs/queues`) with workers (`jobs/workers`) that run as separate processes started alongside the API.
5. Cache read-heavy queries with the Redis cache-aside helper; enqueue a cache-invalidation job after any mutation that affects cached data. Follow the `resource:JSON.stringify(query)` key format.

## Naming & Structure

6. Use the documented file/folder naming: camelCase files, `{entity}Controller.ts`, `{entity}Service.ts`, `{name}Queue.ts`/`{name}Worker.ts`, plural folders for collections.
7. Group controllers and routes by audience (`admin/`, `api/`) and version routes under `/api/v1`.
8. Export handlers as named constants; default-export only routers, upload middleware, and queue modules.
9. Redeclare `CustomRequest` locally where middleware-attached fields are consumed, matching existing practice.

## Requests & Responses

10. Validate with express-validator chains as the leading elements of the controller array; check `validationResult` first in the handler and forward the first error via `next(createError(msg, 400, errorCode.invalid))`.
11. Sanitize text inputs in-chain (`.trim()`, `.escape()`, `sanitizeHtml` for rich text).
12. Respond with `{ message, ...namedPayload }` and the documented status codes; never wrap in a `data` envelope or add a `success` boolean.
13. Implement list endpoints with the `limit + 1` pagination trick, offering offset (`page`/`limit`) and/or cursor (`cursor`/`limit`) variants with the documented metadata fields.

## Errors

14. Create errors only via `createError(message, status, code)` or the throwing guard helpers in `utils/`; add new codes to the central `errorCode` map in `config/`.
15. Let the single terminal error middleware in `app.ts` format all failures; do not write per-route error responses.

## Database

16. Define all models in the single `prisma/schema.prisma` following the naming/timestamp/enum conventions; access the DB only through services.
17. Do not add transactions, soft deletes, or query abstractions that the reference does not use, unless a requirement demands atomicity — and then call it out explicitly.

## Auth

18. Reuse the cookie-based JWT mechanism with refresh-token rotation and the `authorise(permission, ...roles)` factory. Choose role values from the new project's requirements — never copy the reference roles.

## Domain

19. Model the **new project's own domain**. Nothing in this spec requires products, orders, carts, or any reference-domain concept; those names appear only as generic illustrations.
20. Do not treat spec examples as requirements. If a detail is not covered by the spec or the new requirements, choose the option most consistent with the documented patterns.

## Hygiene

21. Never commit secrets; keep `.env` gitignored and make `.env.example` complete.
22. Keep dependencies aligned with the reference stack (Express 5, Prisma + driver adapter, ioredis, BullMQ, express-validator, i18next) unless a requirement forces a change.
23. Do not "fix" documented quirks (401-vs-403 authorization statuses, 409 for not-found guards, multiple Prisma client instances) without explicit instruction — consistency with the reference format takes priority over textbook best practices.
