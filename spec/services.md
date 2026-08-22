# Services

## Role

Services (`src/services/{entity}Service.ts`) are the **data-access layer**. They wrap Prisma model calls behind named async functions. In this repository services deliberately do **not** contain business rules — orchestration, conditionals about workflow state, and HTTP concerns live in controllers (see [architecture.md](./architecture.md)).

## Conventions

- One file per domain concept: `{entity}Service.ts` (`authService`, `postService`, `settingService`, `userService`, ...).
- Named `const` arrow-function exports; one function per operation.
- Function names are verb-first and map to a single Prisma call or small composition:
  - `get{Entity}By{Field}`, `get{Entity}ById`, `get{Entities}List`
  - `create{Entity}`, `update{Entity}(id, data)`, `delete{Entity}(id)`
  - upsert-style helpers (`createOrUpdateSettingStatus`)
- Arguments are primitives or plain data objects; returns are the raw Prisma result (no DTO mapping layer).
- Input types may be declared as exported `type X = { ... }` in the service file, though many functions accept `any`.

## Typical Shapes

```ts
// simple lookup
export const getThingById = (id: number) =>
  prisma.thing.findUnique({ where: { id } });

// list with caller-built options (pagination/filtering decided by the controller)
export const getThingsList = async (options: any) =>
  prisma.thing.findMany(options);

// relation-aware write
export const createAThing = async (data: ThingArgs) => {
  const payload: any = {
    name: data.name,
    owner: { connect: { id: data.ownerId } },
    group: { connectOrCreate: { where: { name: data.group }, create: { name: data.group } } },
  };
  if (data.labels?.length) {
    payload.labels = { set: [], connectOrCreate: data.labels.map((n) => ({ where: { name: n }, create: { name: n } })) };
  }
  return prisma.thing.create({ data: payload });
};
```

## Query Options Pattern

For lists, the **controller builds the full Prisma options object** (`where`, `take`, `skip`, `cursor`, `select`, `orderBy`) and passes it to a generic service list function. Services stay shape-agnostic.

## Transactions & Error Handling

- No transaction usage; sequential awaited calls.
- Services do not try/catch or convert errors — Prisma errors propagate to the global error handler, and "expected" emptiness is handled by controller-side guard helpers (`checkModelIfExist`, etc.).

## Prisma Client Usage

- Import the shared extended client from `src/services/prismaClient.ts` when computed result fields are wanted.
- Several existing services instantiate their own client with the adapter pattern instead — either style appears in the codebase; prefer the shared import for new code within the same architecture.
