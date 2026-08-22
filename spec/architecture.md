# Architecture

## Actual Request Flow

The reference backend follows this flow:

```
Request
  ↓
Global middleware pipeline (app.ts)
  morgan → helmet → urlencoded/json body parsing → cookieParser
  → cors → compression → rate limiter → i18next → static files
  ↓
Route mounting (src/routes/v1/index.ts)
  router.use("/api/v1", maintenance, ...)
  router.use("/api/v1/users", maintenance, ...)
  router.use("/api/v1/admins", maintenance, auth, authorise(...), ...)
  ↓
Per-route middleware (declared inline on the route)
  auth (JWT cookie verification), upload (multer), etc.
  ↓
Controller (array: [validation chains..., async handler])
  - runs express-validator chains first
  - handler validates results, orchestrates the use case
  ↓
Service functions (src/services/*Service.ts)
  - thin wrappers over Prisma model calls
  ↓
Prisma client (driver adapter) → Database
```

## Layer Responsibilities

### Routes (`src/routes/v1`)
- Create `express.Router()` instances and map HTTP method + path to controller handlers.
- Declare per-route middleware inline (e.g. `auth`, `upload.single(...)`, `authorise(...)`).
- Group routers by audience: a public/user-facing router, an admin router, an auth router, and a health router.
- Mounting happens in `src/routes/v1/index.ts`, which applies shared middleware (`maintenance`, `auth`, `authorise`) at the mount point for the whole group.

### Controllers (`src/controllers`)
- Exported as named constants. Each handler is either:
  - an **array** `[...validationChains, asyncHandler]` (the dominant pattern), or
  - a plain async function (for endpoints without body/query validation).
- The handler's first step is always `validationResult(req)`; on failure it calls `next(createError(...))`.
- Controllers **contain the use-case orchestration logic**: they call services, check results via `utils/check` / `utils/auth` assertion helpers, interact with Redis cache helpers, enqueue BullMQ jobs, and shape the JSON response.
- Controllers are not "thin" in the classic sense — business rules (state transitions, counters, ownership checks) live here, not in services.

### Services (`src/services`)
- One file per domain concept (`{entity}Service.ts`).
- Export named async functions that accept primitives or plain data objects and return Prisma query results directly.
- No business rules, no HTTP concepts — just data access composition (e.g. building `connectOrCreate` payloads).
- Some services instantiate their own Prisma client; see [repositories.md](./repositories.md).

### Data Access
- There is **no separate repository layer**. Services + Prisma client are the data-access layer.
- Prisma client is generated into `src/generated/prisma` (gitignored copy also at `/generated`).
- Client instances are created with a driver adapter (e.g. `PrismaPg` with `DATABASE_URL`). One shared instance in `src/services/prismaClient.ts` is extended with `$extends({ result })` computed fields; other services create their own instances.

### Cross-Cutting Concerns
- **Validation:** express-validator chains inside the controller array (see [request-validation.md](./request-validation.md)).
- **Authentication:** `middlewares/auth.ts` — JWT cookie verification with refresh-token rotation, sets `req.userId`.
- **Authorization:** `middlewares/authorise.ts` — factory `authorise(permission, ...roles)` returning middleware; a pure helper twin exists in `utils/authorise.ts` for in-handler permission checks.
- **Errors:** thrown or `next(createError(...))`, handled once by the terminal error middleware in `app.ts` (see [error-handling.md](./error-handling.md)).
- **Caching:** Redis cache-aside via `utils/cache.ts` `getOrSetCache(key, cb)` with 1-hour TTL; cache keys follow `resource:JSON.stringify(queryOrId)`.
- **Background jobs:** BullMQ. Queues defined in `src/jobs/queues`, workers in `src/jobs/workers`. Workers run as **separate processes** (started in parallel with the API via `npm-run-all`). Write operations enqueue cache-invalidation jobs after mutating data.
- **i18n:** i18next HTTP middleware; messages resolved with `req.t("key")`; locale files in `src/locales/{lng}/translation.json`.
- **File uploads:** multer disk storage into `uploads/images`; optimization jobs write webp derivatives to `uploads/optimize`; both served statically.

## Where Things Belong

| Concern | Location |
|---|---|
| URL/method mapping | `routes/v1/*` |
| Input validation chains | controller arrays (`controllers/*Controller.ts`) |
| Use-case orchestration / business rules | controller handler body |
| Database queries | `services/*Service.ts` (Prisma calls) |
| Assertion/guard checks that throw | `utils/check.ts`, `utils/auth.ts` |
| Error construction | `utils/error.ts` + `config/errorCode.ts` |
| Token generation, OTP, random values | `utils/generate.ts` |
| Cache read/write | `utils/cache.ts` |
| Async work | `jobs/queues/*` + `jobs/workers/*` |
| Translated user-facing messages | `locales/{lng}/translation.json` via `req.t()` |

## Dependency Wiring

- No DI container, no inversion-of-control framework. Dependencies are imported directly via relative paths (`../../services/...`, `../../utils/...`).
- Request-scoped state is passed by augmenting the request: each file locally declares `interface CustomRequest extends Request { userId?: number; user?: any }` and middleware attach `req.userId` / `req.user`.
- Configuration comes from `process.env` read at module load (dotenv loaded via `import "dotenv/config"` at entry points).
