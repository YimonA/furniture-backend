# Request Validation

## Library & Location

- Validation uses **express-validator** (`body`, `query`, `param` imports).
- Chains are declared **inline in the controller file** as the leading elements of the exported controller array — there is no central schema directory and no separate validation middleware module.

## Pattern

```ts
export const updateThing = [
  body("id", "Id is required.").isInt({ min: 1 }),
  body("name", "Name is required.").trim().notEmpty().escape(),
  query("cursor", "Cursor must be an id").isInt({ gt: 0 }).optional(),
  param("id", "Id is required.").isInt({ gt: 0 }),

  async (req: CustomRequest, res: Response, next: NextFunction) => {
    const errors = validationResult(req).array({ onlyFirstError: true });
    if (errors.length > 0) {
      return next(createError(errors[0].msg, 400, errorCode.invalid));
    }
    // ... handler continues
  },
];
```

Key elements of the pattern:

1. Each chain carries a **default human-readable message** as its second argument.
2. The handler checks `validationResult(req).array({ onlyFirstError: true })` at the top.
3. On failure it forwards **only the first error message** with status `400` and code `errorCode.invalid` via `next(createError(...))`. No field-level error map is returned.
4. Routes that accept multipart uploads run the multer middleware on the route **before** the controller array; when validation fails after upload, handlers clean up stored files before erroring.

## Sanitization

- Text fields are sanitized inside the chains: `.trim()`, `.escape()`.
- Rich-text/HTML fields use `.customSanitizer((value) => sanitizeHtml(value))`.
- Comma-separated list inputs are transformed in-chain via `.customSanitizer` into arrays.

## Required / Optional

- Required: `.trim().notEmpty()` plus a type/rule check.
- Optional: `.optional()` or `.optional({ nullable: true })`, always with the rule still applied when present.

## Coverage by Input Source

| Source | Mechanism |
|---|---|
| Body | `body(...)` chains — dominant case |
| Query | `query(...)` chains (pagination params, language code, filters read manually after validation) |
| Path | `param(...)` chains (e.g. `:id` as int greater than 0) |
| Files | Not express-validator; enforced in-handler via `checkUploadFile(file)` guard from `utils/check.ts` |

## Cross-Field Rules

- Cross-field logic (e.g. confirm-password matching) is done either with `.custom((value, { req }) => ...)` throwing inside the chain, or as an explicit comparison in the handler producing `createError(...)`.
