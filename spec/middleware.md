# Middleware

## Global Pipeline (registration order in `src/app.ts`)

```
1. morgan("dev")                    # HTTP request logging
2. helmet(...)                      # security headers (crossOriginResourcePolicy: "cross-origin")
3. express.urlencoded({ extended: true })
4. express.json()                   # JSON body parsing
5. cookieParser()                   # cookie parsing (required by auth)
6. cors(whitelistCallback)          # origin whitelist function + credentials: true
7. compression()                    # response compression
8. limiter                          # express-rate-limit: 15 requests / 1 minute / IP,
                                    # standard draft headers, no legacy headers
9. i18next http middleware          # language detection (querystring, then cookie) + i18next cookie cache
10. manual header middleware        # sets Cross-Original-Resource-Policy: same-site
11. express.static("public"), express.static("uploads")
12. routes (mounted /api/v1 trees)
13. terminal error middleware       # last; 4-arg signature; see error-handling.md
```

There is no 404 catch-all middleware — unmatched requests fall through to Express's default.

## Route-Group Middleware (mount time, `src/routes/v1/index.ts`)

```
router.use("/api/v1",        maintenance, authRoutes)
router.use("/api/v1/users",  maintenance, userRoutes)
router.use("/api/v1/admins", maintenance, auth, authorise(true, "<ADMIN_ROLE>"), adminRoutes)
```

`maintenance` runs first for every group; the admin group additionally chains authentication and role authorization before any admin controller executes.

## Per-Route Middleware

Declared inline on route definitions:

```ts
router.get("/{resource}", auth, listHandler);
router.get("/{resource}/:id", auth, getHandlerArray);   // array = validators + handler
router.post("/{resource}", auth, upload.single("image"), createHandlerArray);
```

## Middleware Inventory

| Middleware | File | Type | Responsibility |
|---|---|---|---|
| `auth` | `middlewares/auth.ts` | per-route | JWT cookie verification, refresh rotation, sets `req.userId` |
| `authorise(permission, ...roles)` | `middlewares/authorise.ts` | factory, mount or per-route | DB-backed role check, sets `req.user` |
| `maintenance` | `middlewares/maintenance.ts` | mount-level | 503 gate when a settings flag is on; IP whitelist bypass (localhost variants) |
| `limiter` | `middlewares/rateLimiter.ts` | global | IP rate limiting |
| `upload` / `uploadMemory` | `middlewares/uploadFile.ts` | per-route | multer disk/memory storage, mime filter (images), 10 MB limit, timestamp-random filenames |

## Request-State Conventions

- Middlewares communicate via augmented request properties: `req.userId` (auth), `req.user` (authorise). Each consuming file redeclares `interface CustomRequest extends Request { userId?: number; user?: any }` locally.
- Async middlewares are used for DB-backed checks (`authorise`, `maintenance`); errors are forwarded with `next(createError(...))`.

## Writing New Middleware

1. Export a named `const` (or factory returning) `(req, res, next) => ...` from `src/middlewares/`.
2. Forward failures with `createError(message, status, errorCode.X)` — never `res.json` directly from middleware.
3. Attach any request-scoped data onto the request and document the `CustomRequest` field.
4. Register global middlewares in `app.ts` in the established order; group middlewares at mount points in `routes/v1/index.ts`.
