# Repositories

## Status: No Dedicated Repository Layer

**The reference repository does not use a repository pattern.** There is no `repositories/` directory, no interface-implementation pairs, and no data-access abstraction over the ORM.

The responsibilities a repository layer would normally hold are split as follows:

| Concern | Where it actually lives |
|---|---|
| Query execution | `src/services/{entity}Service.ts` (direct Prisma calls) |
| Query shaping (filters, pagination, projection) | Controllers build the Prisma `options` object and pass it to service list functions |
| Relationship loading | `select` / `include` / `omit` objects written at the call site |
| Result guards (not-found, duplicates) | `utils/check.ts` / `utils/auth.ts` assertion helpers called from controllers |
| Caching of query results | `utils/cache.ts` (`getOrSetCache`) wrapped around service calls in controllers |

## What This Means for a New Project

- **Do not invent a repository layer.** New data access should be added as `{entity}Service.ts` files following [services.md](./services.md).
- CRUD naming and composition conventions described there are the effective "repository conventions" of this architecture.
- If a future requirement genuinely forces an abstraction boundary, that would be an architectural deviation requiring explicit justification — see [development-rules.md](./development-rules.md).
