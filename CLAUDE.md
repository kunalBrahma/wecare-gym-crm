# CLAUDE.md

Gym CRM. A web app for running a gym: members, employees, attendance, memberships, budget and expenses, and admin access control.

Read `plan.md` for architecture and schema. Read `task.md` for what to build next and what is done. Update `task.md` as you finish work.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19.2 + TypeScript (strict)
- Node.js 24 LTS (Next 16 needs 20.9 or newer)
- Prisma ORM 7 with PostgreSQL (`@prisma/adapter-pg` driver adapter)
- shadcn/ui for all UI (Tailwind v4, Radix under the hood)
- react-hook-form + zod 4 (`@hookform/resolvers/zod`) for every form
- Auth.js v5 (`next-auth@beta`, credentials provider) for sessions
- TanStack Table for data tables (shadcn data-table pattern)
- Package manager: **bun**
- Docker + Docker Compose for local dev and production
- GitHub Actions for CI/CD, images pushed to GitHub Container Registry (GHCR)

## Commands

```bash
bun install
bun dev                      # start dev server
bun run build                # production build
bun run lint                 # eslint . (flat config; `next lint` no longer exists)
bun run typecheck            # next typegen && tsc --noEmit
bunx prisma migrate dev      # create and apply a migration
bunx prisma generate         # regenerate client
bunx prisma studio           # inspect data
bunx prisma db seed          # seed super admin + sample data
bunx shadcn@latest add <component>

docker compose up -d db                  # start only Postgres for local dev
docker compose up --build                # run app + db in containers
docker compose down                      # stop everything
docker compose logs -f app               # follow app logs
docker build -t gym-crm .                # build production image
```

Run `bun run typecheck` and `bun run lint` before calling any task done.

## Next.js 16 rules

This is Next.js 16. APIs and conventions differ from older versions and from most training data. Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/` (for example `01-app/02-guides/upgrading/version-16.md`, `01-app/03-api-reference/03-file-conventions/proxy.md`).

- **`proxy.ts`, not `middleware.ts`.** It lives at `src/proxy.ts` and exports a function named `proxy`. It runs on the Node.js runtime, and the `runtime` option is not allowed there.
- **The proxy does only optimistic checks.** It reads the session cookie or JWT and redirects; it never queries the database. The real check is in the server action or page.
- **Request APIs are async only.** `await params`, `await searchParams`, `await cookies()`, `await headers()`. Type pages with the generated helpers: `PageProps<"/members/[id]">`, `LayoutProps<"/">`, `RouteContext<"/api/health">` (from `next typegen`).
- **Turbopack is the default** for `dev` and `build`. Do not add a `webpack` config to `next.config.ts`.
- **`typedRoutes: true`** in `next.config.ts`, so `<Link href>` and `router.push` are type-checked.
- **Cache invalidation after mutations:** use `revalidatePath()` (or `updateTag()` for read-your-writes). `revalidateTag()` now needs a second argument (`revalidateTag("members", "max")`). Use `refresh()` from `next/cache` to refresh the client router from an action.
- **No `cacheComponents` for v1.** Almost all data is per-user and dynamic, so leave it off. Revisit only if a page needs a static shell.
- **Parallel route slots need a `default.tsx`**, or the build fails.
- **ESLint uses flat config** (`eslint.config.mjs`). Run `eslint .` directly.
- **React 19.2 is available:** `useActionState`, `useOptimistic`, `useEffectEvent`, `<Activity>`. Prefer these over hand-rolled state where they fit.

## Project structure

```
src/
  proxy.ts                   # route-level auth + permission redirects (was middleware.ts)
  generated/prisma/          # Prisma 7 client output, gitignored
  app/
    (auth)/login/
    (dashboard)/
      layout.tsx             # sidebar + header shell (dashboard-01)
      page.tsx               # overview
      members/
      employees/
      attendance/
      memberships/
      finance/               # budgets, expenses, payments
      admin/                 # sub admins, roles, permissions
      settings/
  components/
    ui/                      # shadcn only, do not hand edit unless needed
    shared/                  # data-table, page-header, confirm-dialog, empty-state
    <feature>/               # feature specific components
  lib/
    db.ts                    # prisma singleton (PrismaPg adapter)
    auth.config.ts           # DB-free Auth.js config, shared with proxy.ts
    dal.ts                   # getCurrentUser (fresh from DB), requireUser, requireAccess
    action.ts                # createAction(): session -> permission -> zod -> handler -> log -> revalidate
    format.ts                # formatINR, toPaise, IST date helpers
    pagination.ts            # PAGE_SIZE, pageParams()
    auth.ts                  # Auth.js config
    permissions.ts           # permission keys + can() helper
    utils.ts
  actions/                   # server actions, one file per feature
  schemas/                   # zod schemas, shared by client and server
  hooks/
prisma/
  schema.prisma
  seed.ts
prisma.config.ts             # Prisma 7 config: schema path, DATABASE_URL, seed command
.github/
  workflows/
    ci.yml                   # lint, typecheck, prisma validate, build on every push
    deploy.yml               # build image, push to GHCR, deploy on main
Dockerfile                   # multi-stage production image
docker-compose.yml           # local dev (app + postgres)
docker-compose.prod.yml      # production (app + postgres)
.dockerignore
.env.example
```

## UI rules

- Use shadcn/ui components for everything. Check if a component exists (`bunx shadcn@latest add`) before writing custom markup.
- Base layout comes from the `dashboard-01` block. Keep the sidebar, header and content area structure from it.
- Clean and minimal. Neutral palette, one accent color, plenty of whitespace. No decorative gradients or heavy shadows.
- Typography: Inter for all UI text (`--font-sans`), JetBrains Mono only for codes and IDs (`font-mono`). The type scale in `globals.css` is one step up from Tailwind's default (`text-xs` 13px, `text-sm` 15px, `text-base` 16px, `text-lg` 19px). Body text is `text-sm` regular. Headings use `font-semibold` at most, never bold or black. Page titles `text-2xl`. Numbers in tables and stat cards use `tabular-nums`.
- Mobile first. Every page must work at 360px width.
  - Sidebar collapses to a sheet on mobile.
  - Tables become card lists below `md`, or scroll horizontally inside a container.
  - Dialogs become drawers on mobile (use `Drawer` below `md`).
  - Tap targets at least 40px high.
- Always build the loading state (`Skeleton`), empty state, and error state.
- Use `sonner` toasts for action feedback. Use `AlertDialog` for every delete.
- Dates: `date-fns`. Currency: INR, formatted with `Intl.NumberFormat("en-IN")`.
- Support light and dark mode through shadcn theme variables. Do not hardcode colors.

## Forms

- Every form uses `react-hook-form` with `zodResolver`. The shadcn registry for this style (`radix-nova`) has no `form` component; use `Controller` + shadcn `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup` (see `src/components/auth/login-form.tsx`).
- Use `SubmitButton` from `components/shared/submit-button.tsx` and `ResponsiveDialog` for forms in dialogs.
- Every password field uses `PasswordInput` from `components/shared/password-input.tsx` (show/hide toggle). Never a plain `<Input type="password">`.
- One zod schema per entity in `src/schemas/`. The same schema validates on the client and again in the server action.
- Submit button shows a pending state and is disabled while submitting.
- Never trust client input. Re-validate on the server.

## Data and server rules

- Mutations go through server actions in `src/actions/`. Reads happen in server components via Prisma where possible.
- Every server action does, in this order: get session, check permission, validate input, run query, `revalidatePath`.
- Return a typed result: `{ success: true, data } | { success: false, error }`. Do not throw to the client for expected errors.
- Money is stored as integer paise (`Int`), never floats. Convert only at the display edge.
- Use soft delete (`deletedAt`) for members, employees and expenses. Hard delete only for non-critical rows.
- Add indexes for any column used in filters or sorts (dates, status, foreign keys).
- Paginate on the server for every list. Default page size 20.
- Store all timestamps in UTC. Display in `Asia/Kolkata`.

## Roles and access control

Two role types:

- `ADMIN`: full access to everything. Only an admin can create or edit sub admins.
- `SUB_ADMIN`: access limited to the permissions the admin grants.

Permissions are `module:action` keys, for example `members:create`, `finance:read`, `attendance:update`.

- Modules: `members`, `employees`, `attendance`, `memberships`, `finance`, `reports`, `settings`.
- Actions: `read`, `create`, `update`, `delete`.
- A sub admin stores a list of permission keys. The admin edits them from a checkbox matrix in `/admin`.
- Enforce permissions in three places: route level (`proxy.ts` checks sign-in and admin-only routes from the JWT; each module's `layout.tsx` calls `requireAccess()` against fresh DB permissions, since JWT permissions go stale), server actions (mutation level), and UI (hide buttons and nav items). The server check is the one that counts. The UI check is only for UX.
- Use `can(user, "members:delete")` from `lib/permissions.ts` everywhere. Do not compare role strings inline.
- Nobody can edit their own permissions. The last active admin cannot be deleted or deactivated.

## Attendance rules

- Two kinds: employee attendance and member attendance. Separate tables, shared UI patterns.
- One mark per person per day: `PRESENT` or `ABSENT`. No check-in or check-out times. Staff never enter a time; the server saves the date and the time of marking (`markedAt`).
- Members: search, then mark present. Only allowed while a membership covers that day. No mark means absent; removing a mark (`attendance:delete`) makes the member absent again. A unique `(memberId, date)` blocks duplicates.
- Employees: Present/Absent toggle on the roster. Marking again changes the status and updates `markedAt`.
- Today needs `attendance:create`. Marking a past day also needs `attendance:update` and records who edited.

## Finance rules

- Expense: amount, category, date, payment method, note, optional receipt URL.
- Budget: a monthly amount per category. Show spent vs budget with a progress bar. Warn at 80 percent.
- Membership payments count as income. Employee salary payouts count as expenses.
- Monthly summary: income, expenses, net, per category breakdown.

## Docker

- `Dockerfile` is multi-stage: `deps` (bun install), `builder` (prisma generate + next build), `runner` (standalone output only).
- Base image: `oven/bun` for install and build, `node:24-slim` for the runner.
- Set `output: "standalone"` in `next.config.ts`.
- Run as a non-root user in the runner stage.
- Run `prisma migrate deploy` on container start, before the server boots. Never run `migrate dev` in a container.
- Add a `/api/health` route that checks the DB connection. Use it for the Docker `HEALTHCHECK` and the compose healthcheck.
- `docker-compose.yml` runs `app` and `db` (Postgres). `db` uses a named volume and a healthcheck. `app` depends on `db` being healthy.
- Keep `.dockerignore` tight: `node_modules`, `.next`, `.git`, `.env*`, `*.md`.
- Config comes from environment variables only. No secrets baked into the image.

## CI/CD (GitHub Actions)

`ci.yml` runs on every push (and on pull requests, if any are opened):

1. Checkout, set up bun, `bun install --frozen-lockfile`
2. `bun run lint`
3. `bun run typecheck`
4. `bunx prisma validate`
5. `bun run build`

`deploy.yml` runs on push to `main`, after CI passes:

1. Build the Docker image
2. Push to GHCR, tagged with the commit SHA and `latest`
3. SSH into the server, pull the new image, run `docker compose -f docker-compose.prod.yml up -d`
4. Hit `/api/health` and fail the job if it does not return 200

Rules:

- Secrets live in GitHub Actions secrets and on the server `.env`. Never in the repo.
- Cache bun dependencies and Docker layers to keep builds fast.
- Database migrations ship in the same commit as the code that needs them.

## Git workflow

- All work happens directly on `main`. No feature branches, no pull requests.
- Commit locally when a phase (or a requested change) is done and its gates pass. The user pushes to GitHub themselves.
- Never push, force-push, or create branches unless the user asks.

## Code style

- TypeScript strict, no `any`. Use `unknown` and narrow.
- Named exports for components, default exports only where Next.js requires them.
- Server components by default. Add `"use client"` only for interactivity.
- Keep components small. Extract when a file passes about 200 lines.
- File names in kebab-case. Components in PascalCase.
- Use `@/` path alias.
- No commented out code. No unused imports. No `console.log` left behind.

## Do not

- Do not create `middleware.ts`, and do not read `params`, `searchParams`, `cookies()` or `headers()` synchronously.
- Do not query the database inside `proxy.ts`.
- Do not add UI libraries besides shadcn/ui and its dependencies. Exception approved by the user: `react-icons` for brand icons lucide does not have (e.g. `FaWhatsapp`). Use lucide for everything else.
- Do not write raw SQL unless Prisma cannot do it.
- Do not store passwords in plain text. Hash with `bcrypt`.
- Do not skip the permission check because the UI already hides the button.
- Do not edit generated files in `node_modules` or `prisma/migrations` after they are applied.
- Do not mark a task done in `task.md` until it works on mobile and desktop.
- Do not commit `.env` files or secrets. Only `.env.example` goes in the repo.
- Do not run `prisma migrate dev` against production. Use `prisma migrate deploy`.
- Do not push straight to `main`. Open a PR and wait for CI.