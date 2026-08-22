# Error Handling

## Error Construction

There are **no custom error classes**. Errors are plain `Error` objects augmented with `status` and `code` properties.

Factory — `src/utils/error.ts`:

```ts
export const createError = (message: string, status: number, code: string) => {
  const error: any = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};
```

Two usage styles exist:

1. **Forward to next:** `return next(createError(message, 401, errorCode.unauthenticated));` — used inside handlers and middlewares.
2. **Throw from guard helpers** — `src/utils/auth.ts` and `src/utils/check.ts` export small assertion functions that build and throw the same augmented errors (e.g. `checkUserIfNotExist`, `checkModelIfExist`, `checkUploadFile`, `checkOtpRow`). Thrown errors propagate to the terminal handler because handlers are async.

## Central Error-Code Map

`config/errorCode.ts` exports a single `errorCode` object of stable string codes:

```ts
export const errorCode = {
  invalid: "Error_Invalid",
  invalidPassword: "Error_InvalidPassword",
  unauthenticated: "Error_Unauthenticated",
  attack: "Error_Attack",
  accessTokenExpired: "Error_AccessTokenExpired",
  userExist: "Error_UserAlreadyExist",
  overLimit: "Error_OverLimit",
  otpExpired: "Error_OtpExpired",
  requestExpired: "Error_RequestExpired",
  accountFreeze: "Error_AccountFreeze",
  unauthorised: "Error_Unauthorised",
  maintenance: "Error_Maintenance",
};
```

New projects should keep the *mechanism* (one exported map of `camelCaseKey -> "Error_SnakeValue"`) but define codes fitting their own domain.

## Terminal Error Middleware

The last middleware in `app.ts` handles everything:

```ts
app.use((error, req, res, next) => {
  const status = error.status || 500;
  const message = error.message || "Server Error";
  const errorCode = error.code || "Error_Code";
  res.status(status).json({ message, error: errorCode });
});
```

Behavior:

- Reads `error.status`, falls back to `500`; reads `error.code`, falls back to `"Error_Code"`.
- Returns `{ message, error }` in the standard error body shape.
- No stack traces, no environment-based verbosity switching, no error serialization of extra fields.

## Status Mapping Conventions

| Condition | Status | Typical code |
|---|---|---|
| Validation chain failure | 400 | `invalid` |
| Missing/expired/invalid credentials | 401 | `unauthenticated` |
| Wrong password / OTP | 401 | `invalid` or `invalidPassword` |
| Role not permitted | 401 (in middleware) / 403 (ownership checks in handlers) | `unauthorised` |
| OTP/request expired | 403 | `otpExpired` / `requestExpired` |
| Daily attempt limit hit | 405 | `overLimit` |
| Entity already exists / model not found via guards | 409 | `userExist` / `invalid` |
| Maintenance mode | 503 | `maintenance` |
| Suspected tampering | 400/401 | `attack` |
| Anything unhandled | 500 | `"Error_Code"` |

Note: the repository is not fully consistent here (authorization failures return 401 from the middleware but 403 for ownership checks inside handlers; some not-found guards use 409). Preserve this behavior rather than normalizing it unless explicitly asked.

## Database Errors

There is no dedicated Prisma-error translation layer. Prisma exceptions bubble up as-is and fall through to the 500 fallback of the terminal middleware.

## Logging on Errors

- No logger library. Handlers/middlewares occasionally `console.log` context; workers log job completion/failure via console.
