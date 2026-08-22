# API Conventions

## Versioning & URL Structure

- All routes are versioned under `/api/v1` and mounted in `src/routes/v1/index.ts`:
  - `/api/v1` — auth flows
  - `/api/v1/users` — user-facing resource routes (router file `routes/v1/api/index.ts`)
  - `/api/v1/admins` — administrative resource routes (router file `routes/v1/admin/index.ts`)
  - Health route exists as `routes/v1/health.ts` (its public mount is currently commented out)
- Resource names are **lowercase plural nouns** in the path: `/{resources}`, `/{resources}/:id`.
- Sub-actions that are not pure CRUD use **kebab-case verb phrases**: `/change-language`, `/change-password`, `/profile/upload`, `/posts/infinite`, `/toggle-favorite`.

## Generic Endpoint Shape

```
GET    /api/v1/{resource}              # list with pagination (+ query filters)
GET    /api/v1/{resource}/infinite     # cursor-paginated list variant
GET    /api/v1/{resource}/:id          # single item detail
POST   /api/v1/{resource}              # create (admin group; may accept multipart)
PATCH  /api/v1/{resource}              # update (admin group)
DELETE /api/v1/{resource}              # delete (admin group)
```

Observed deviations from REST orthodoxy that are part of this repo's format:

- **Update/delete take the id in the JSON body**, not the path (`PATCH /{resource}` + `body("productId")`), while single-item reads use path params.
- Admin create/update routes attach upload middleware inline (`upload.single("image")`, `upload.array("images", 4)`).

## HTTP Methods & Status Codes

| Situation | Code |
|---|---|
| Successful read / action | `200` |
| Successful creation | `201` |
| Validation failure | `400` |
| Unauthenticated | `401` |
| Expired OTP/request, forbidden ownership | `403` |
| Daily attempt-limit exceeded | `405` |
| Already-exists / missing-model checks via guards | `409` |
| Unexpected server error | `500` (default) |
| Maintenance mode active | `503` |

## Query Parameters

- **Offset pagination:** `page` (unsigned int, default `1`), `limit` (int above a floor, default `5`). Response includes page metadata.
- **Cursor pagination:** `cursor` (last-seen id) and `limit`. Response includes `nextCursor`/`prevCursor`.
- **Filtering:** comma-separated id lists on a named query param (e.g. one param per relation filter), parsed into `{ in: [...] }` clauses combined with `AND`.
- **Sorting:** fixed `orderBy` inside the controller options (e.g. by update time or id); there is no generic sort parameter convention.
- **Search:** no generic search convention exists in the repository.
- **Language:** i18next detects locale from querystring (`?lng=`) or cookie.

## Authentication Requirements

- Public: auth flow endpoints (`/register`, `/login`, OTP steps, password reset steps), language change.
- Protected: most `/users`-group routes carry per-route `auth`; all `/admins`-group routes get `auth` plus `authorise(...)` at mount time. See [authentication-authorization.md](./authentication-authorization.md).

## Controllers

- One exported handler per endpoint, grouped in a `{entity}Controller.ts` per audience folder (`admin/`, `api/`).
- Handler is an array `[...validators, asyncHandler]` when it accepts input; plain async function when it does not.
