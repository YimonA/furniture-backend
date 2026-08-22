# Authentication & Authorization

## Mechanism

- **JWT-based, cookie-delivered.** Two tokens are issued as httpOnly cookies:
  - `accessToken` — short-lived (15 minutes), payload `{ id }`, signed with `ACCESS_TOKEN_SECRET`.
  - `refreshToken` — long-lived (30 days), payload `{ id, phone }` (id + a second identifying claim), signed with `REFRESH_TOKEN_SECRET`.
- Cookie options: `httpOnly: true`, `secure`/`sameSite` switch on `NODE_ENV === "production"` (`secure: true`, `sameSite: "none"` in production; `"strict"` otherwise), `path: "/"`.
- Tokens are **not** returned in the JSON body for web clients (body-return is commented out, reserved for a future mobile client; an `x-platform: mobile` header is already inspected by the auth middleware).

## Refresh-Token Rotation

The user record stores the currently valid refresh token in a dedicated column (`randToken`). Rotation rules:

1. On login / account creation: both tokens issued; `randToken` persisted.
2. On every request, `middlewares/auth.ts` verifies the **access token**:
   - Valid → attach `req.userId = decoded.id`, continue.
   - Missing or expired → verify the **refresh token**, check it matches the stored `randToken`, then re-issue both tokens, persist the new refresh token, set new cookies, and continue.
   - Invalid refresh token / mismatched user claims / unknown user → 401 with code `unauthenticated`.
3. Logout and password change rotate `randToken` to a random value (or empty string) so old refresh tokens become unusable, and clear cookies.

## Authentication Flow of the Reference Repo

The reference uses a phone + OTP registration/login pipeline (`register → verify-otp → confirm-password`, plus `forgot-password → verify → reset-password`) with hashed OTPs, per-day attempt counters, and single-use tokens. This flow is **domain-specific**: a new project should keep the *architectural shape* (multi-step auth endpoints on `/api/v1`, token issuance only after full verification, brute-force counters with lockout status) while designing steps appropriate to its own requirements.

## Middleware

### `auth` (`src/middlewares/auth.ts`)
- Reads cookies via `cookie-parser`; performs verification/rotation as above.
- On success attaches `req.userId`.
- Applied per-route on protected routes, or at mount time for whole groups.

### `authorise` factory (`src/middlewares/authorise.ts`)
```ts
authorise(permission: boolean, ...roles: string[])  // returns async middleware
// authorise(true, "ADMIN")        -> allow ONLY listed roles
// authorise(false, "USER")        -> allow everyone EXCEPT listed roles
```
- Loads the current user from the database using `req.userId`, returns 401 if missing, compares `user.role` against the role list, returns 401 (`unauthorised`) when denied, otherwise attaches `req.user` and continues.
- Mount-time usage pattern (whole admin group):
  ```ts
  router.use("/api/v1/admins", maintenance, auth, authorise(true, "ADMIN"), adminRoutes);
  ```

### Pure permission helper (`src/utils/authorise.ts`)
Same boolean/list logic but as a plain function `(permission, userRole, ...roles) => boolean` used **inside handlers** for content-level decisions.

## Roles

Roles come from an enum-backed column on the user model (reference values: `USER`, `ADMIN`, `AUTHOR`). These specific values are **project-specific** — keep the mechanism (enum-backed role column + allow/deny list middleware) and choose values per project requirements. There are no granular permissions/resources tables; authorization is purely role-list based plus in-handler ownership checks (comparing the acting user's id to the record's owner column).

## Account Protection Patterns

- Failed login counter on the user row with daily reset semantics; exceeding the threshold sets a lockout enum status that blocks login until changed.
- OTP/token flows enforce per-day attempt caps and expiry windows checked against the row's `updatedAt`.

## Protected Route Summary

```
Public:      auth flow endpoints, language change
Per-route:   auth                      # most user-facing routes
Mount-level: maintenance, auth, authorise(...)   # entire admin group
```
