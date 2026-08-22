# Response Format

The repository does **not** wrap payloads in a `data` envelope or include a boolean `success` flag. Every JSON response has a top-level `message` string plus named payload fields spread at the top level.

## Success — Single Item

```json
// GET /api/v1/{resource}/:id
{
  "message": "ok",
  "{resource}": { "id": 1, "...": "..." }
}
```

Some handlers return additional named fields instead of a noun key (e.g. `{ message, userId, userName, image }`).

## Success — Creation / Mutation

```json
// 201 or 200
{
  "message": "Successfully created a new {resource}.",
  "{resource}Id": 12
}
```

Mutations commonly echo back only the affected id, not the full record. The `message` is a full human-readable sentence.

## Success — Offset-Paginated List

```json
{
  "message": "ok",
  "prevPage": 1,            // null when on first page
  "currentPage": 2,
  "hasNextPage": true,
  "nextPage": 3,            // null when no next page
  "{resources}": [ { "...": "..." } ]
}
```

Implementation detail: the query fetches `limit + 1` rows; if the extra row exists, `hasNextPage` is true, the extra row is popped, and `nextPage = page + 1`.

## Success — Cursor-Paginated List

```json
{
  "message": "Get all infinite {resources}",
  "nextCursor": 57,          // last item id, or null
  "prevCursor": 42,          // the cursor the client sent, or null
  "hasNextPage": true,
  "{resources}": [ { "...": "..." } ]
}
```

Same `limit + 1` trick with Prisma `cursor`/`skip: 1`.

## Empty Results

Lists return an empty array under the resource key with `hasNextPage: false` and null cursors/pages — no special empty-state body.

## Error Responses

```json
// any failure (see error-handling.md)
{
  "message": "Human-readable error text.",
  "error": "Error_Code"
}
```

## Status Codes

`200` reads/actions, `201` creations, `400` validation, `401` unauthenticated, `403` expired/forbidden, `405` over-limit, `409` conflict guards, `500` fallback, `503` maintenance. See [error-handling.md](./error-handling.md) for the full mapping.

## Metadata

- No API meta block, no request ids, no timing info.
- Auth responses set **httpOnly cookies** rather than returning tokens in the body (token-in-body paths are commented out for future mobile use).
