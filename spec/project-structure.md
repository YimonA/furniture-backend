# Project Structure

## Actual Directory Layout

```
<repo-root>/
├── config/                     # Shared constant configuration (error codes)
│   └── errorCode.ts
├── prisma/
│   ├── schema.prisma           # Single Prisma schema file
│   ├── migrations/             # SQL migrations (timestamped folders + 0_init)
│   └── seed.ts                 # Database seeder (faker-based)
├── prisma.config.ts            # Prisma CLI config (schema, migrations path, seed command)
├── src/
│   ├── app.ts                  # Express app: global middleware pipeline, routes mount, error handler
│   ├── index.ts                # Entry point: loads dotenv, imports workers, listens on PORT
│   ├── script.ts               # Ad-hoc DB playground script
│   ├── controllers/
│   │   ├── admin/              # Admin-facing controllers ({entity}Controller.ts)
│   │   ├── api/                # Public/user-facing controllers ({entity}Controller.ts)
│   │   ├── authController.ts   # Authentication flows (top level)
│   │   └── healthController.ts # Health check
│   ├── services/               # Data-access functions over Prisma ({entity}Service.ts)
│   │   └── prismaClient.ts     # Shared extended Prisma client instance
│   ├── jobs/
│   │   ├── queues/             # BullMQ queue producers ({name}Queue.ts)
│   │   └── workers/            # BullMQ worker processors ({name}Worker.ts), run as separate processes
│   ├── lib/
│   │   └── prisma.ts           # Standalone Prisma client for scripts/seeding
│   ├── locales/
│   │   ├── en/translation.json # English messages
│   │   └── mm/translation.json # Second-language messages
│   ├── middlewares/            # Reusable express middlewares (auth, authorise, check,
│   │                           # maintenance, rateLimiter, uploadFile)
│   ├── routes/v1/              # Versioned routing layer
│   │   ├── index.ts            # Mounts sub-routers under /api/v1 with shared middleware
│   │   ├── admin/index.ts      # Admin router group
│   │   ├── api/index.ts        # User/public router group
│   │   ├── auth.ts             # Auth router
│   │   └── health.ts           # Health router
│   ├── utils/                  # Pure helpers: error factory, guard checks, cache, generators
│   └── generated/prisma/       # Generated Prisma client (checked in here; root /generated is gitignored)
├── uploads/
│   ├── images/                 # Original uploaded files (disk storage)
│   └── optimize/               # Optimized derivatives produced by the image worker
├── .env                        # Local secrets (gitignored)
├── .env.example                # Env template
├── tsconfig.json
└── package.json
```

## Role of Each Directory

| Path | Purpose | Convention |
|---|---|---|
| `src/routes/v1` | URL → controller mapping; per-route and per-group middleware | One router file per audience/domain area; `index.ts` composes them |
| `src/controllers/admin` | Handlers for privileged/admin operations | `{entity}Controller.ts` |
| `src/controllers/api` | Handlers for regular user-facing operations | `{entity}Controller.ts` |
| `src/controllers/*.ts` (root) | Cross-cutting handlers not tied to one audience (`authController`, `healthController`) | camelCase file names |
| `src/services` | All database access via Prisma | `{entity}Service.ts`, named async function exports |
| `src/middlewares` | Express middleware functions/factories | Descriptive lowercase names (`auth.ts`, `rateLimiter.ts`) |
| `src/utils` | Framework-free helpers (throwing guards, error factory, cache client, random generators) | camelCase names matching concern |
| `src/jobs/queues` | BullMQ producers used inside request handling | `{name}Queue.ts`, default export |
| `src/jobs/workers` | BullMQ consumers; independent Node processes | `{name}Worker.ts`; imported by entry point |
| `src/lib` | Infrastructure singletons for non-request contexts (scripts, seed) | — |
| `src/locales/{lng}` | i18next translation catalogs | One `translation.json` per locale code |
| `config/` | App-wide constants outside `src` (currently only error codes) | camelCase file names |
| `prisma/` | Schema, SQL migrations, seed script | Managed by `prisma.config.ts` |
| `uploads/images`, `uploads/optimize` | File storage roots referenced by multer config and workers | Served statically by the app |

## Notes

- The split of `controllers/admin` vs `controllers/api` is an **audience split**, not a domain split — the same entity can appear in both folders. A new project should keep this pattern if it has distinct public vs administrative surfaces.
- There is no dedicated `types/`, `interfaces/`, or `constants/` directory. Shared types are declared in the files that use them (e.g. service arg types) and `CustomRequest` is redeclared per file.
- There is no test directory. See [testing.md](./testing.md).
- No API documentation generator (Swagger/OpenAPI) exists in the repository.
