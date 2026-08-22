# Configuration

## Environment Variables

Configuration is entirely environment-based, loaded via `import "dotenv/config"` at entry points (`src/index.ts`, workers, queue modules, `src/lib/prisma.ts`, `prisma.config.ts`). Values are read directly from `process.env` at module load time — there is no central config module or validation schema.

### Variable Inventory (names only — never commit values)

| Variable | Purpose | Used by |
|---|---|---|
| `NODE_ENV` | `production` toggles secure-cookie/sameSite behavior and other env-dependent switches | auth cookie options |
| `PORT` | HTTP listen port (falls back to `4000` in code) | `src/index.ts` |
| `APP_DEBUG` | Debug flag (declared; not referenced in code) | — |
| `ACCESS_TOKEN_SECRET` | Signing key for short-lived JWT | controllers, auth middleware |
| `REFRESH_TOKEN_SECRET` | Signing key for long-lived JWT | controllers, auth middleware, logout |
| `DATABASE_URL` | Database connection string passed to the Prisma driver adapter | all Prisma client instances |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis connection for cache + BullMQ (code defaults: `127.0.0.1`/`6379`) | `utils/cache.ts`, queues, workers |

The `.env` also documents commented-out alternates for MySQL/SQLite connection styles (`DATABASE_HOST/USER/PASSWORD/NAME/PORT`) kept for adapter swapping.

### `.env.example`

A committed `.env.example` template exists. Note: in the reference repo it is **incomplete** (lists only the first three variables). New projects should list **all** required variables with empty values.

## Secrets Handling

- `.env` is gitignored; secrets must never be written into this spec or any tracked file.
- No secret-management service; local files only.

## Environment Separation

- Only `NODE_ENV` distinguishes environments (drives cookie security flags). There are no per-environment config files (no `config/production.ts`, no deployment manifests) in the repository.

## Startup Configuration

- `prisma.config.ts` — CLI-side: schema location, migrations path, seed command, datasource URL from env.
- `tsconfig.json` — compiler settings.
- Runtime constants that are *not* environment-configurable are hardcoded where used:
  - CORS whitelist array inside `app.ts`
  - Rate limit window/count inside `middlewares/rateLimiter.ts`
  - Token TTLs, OTP expiry windows, attempt limits
  - Cache TTL (1 hour) in `utils/cache.ts`
  - Upload size limits and allowed mime types in `middlewares/uploadFile.ts`
- Static asset directories (`uploads`) are served via `express.static` relative to the process working directory.

## Guidance for a New Project

Keep the mechanism: dotenv loading at entries + `process.env.X` reads + fallback defaults inline (`process.env.PORT || 4000`). Decide which values deserve variables versus hardcoded constants based on the new requirements, and keep `.env.example` complete.
