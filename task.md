# task.md

Check items off as they are finished. A task is done only when it works on mobile (360px) and desktop, passes `bun run typecheck` and `bun run lint`, and has permission checks on the server.

Legend: `[ ]` todo, `[x]` done

---

## Phase 1: Foundation

- [x] Create Next.js app (Next 16.4.3, React 19.2, App Router, TypeScript, Tailwind v4)
- [x] Move `app/` to `src/app/`, point `@/*` at `./src/*`
- [x] Switch to bun: delete `package-lock.json`, run `bun install`, commit `bun.lock`
- [x] Add scripts: `"typecheck": "next typegen && tsc --noEmit"`, `"lint": "eslint ."`
- [x] `next.config.ts`: `output: "standalone"`, `typedRoutes: true` (no webpack config)
- [x] Restore the Next.js agent-rules block in `AGENTS.md` (`next dev` re-adds it anyway)
- [x] `.gitignore`: add `!.env.example`
- [x] `.gitignore`: add `src/generated/` (with the Prisma setup)
- [x] Init shadcn/ui (`bunx shadcn@latest init`)
- [x] Add dashboard-01 block (`bunx shadcn@latest add dashboard-01`)
- [x] Install base shadcn components (see plan.md list; `form` replaced by `field`, see Notes)
- [x] Install deps: prisma, @prisma/client, @prisma/adapter-pg, pg, dotenv, react-hook-form, zod, @hookform/resolvers, next-auth@beta, bcryptjs, date-fns, @tanstack/react-table
- [x] Set up `.env` and `.env.example` (`POSTGRES_*`, `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST`)
- [x] `prisma.config.ts` (schema path, datasource URL, seed command)
- [x] Write Prisma schema from plan.md (`prisma-client` generator, output `src/generated/prisma`)
- [x] Run first migration
- [x] `lib/db.ts` Prisma singleton with `PrismaPg` adapter
- [x] Seed script: one admin user, default expense categories, sample plans
- [x] Auth.js credentials login
- [x] Login page with react-hook-form
- [x] `src/proxy.ts` to protect `(dashboard)` routes (session cookie only, no DB)
- [x] `lib/permissions.ts` with permission keys and `can()` helper
- [x] Dashboard shell: sidebar, header, theme toggle, user menu
- [x] Sidebar hides items without read permission (filter via `meetsRequirement`; re-verified with a real sub admin in Phase 2)
- [x] Mobile sidebar as sheet
- [x] Shared components: `PageHeader`, `DataTable`, `ConfirmDialog`, `EmptyState`, `ResponsiveDialog`, `SubmitButton`, `ListPagination`, `SearchInput`, `SelectFilter`

## Phase 2: Admin and access control

- [x] Sub admin list page
- [x] Create sub admin form (name, email, password)
- [x] Edit sub admin
- [x] Activate / deactivate sub admin
- [x] Reset sub admin password
- [x] Permission matrix UI (module x action checkboxes)
- [x] Permission presets: Front Desk, Accountant, Manager
- [x] Save permissions to `User.permissions`
- [x] Enforce permissions at route level (`proxy.ts`: signed in + admin-only; each module `layout.tsx`: `requireAccess` with fresh DB permissions)
- [x] Enforce permissions in every server action (`createAction` pipeline; re-audit in Phase 9)
- [x] Hide UI actions the user cannot perform (sidebar + admin pages; per-module buttons use `can()` as each module is built)
- [x] Block self permission edits
- [x] Block deleting or deactivating the last admin (v1 has no user delete; accounts are deactivated so history is kept)
- [x] Activity log writes on all mutations
- [x] Activity log viewer in admin

## Phase 3: Members and memberships

- [x] Membership plan CRUD (name, duration, price, active)
- [x] Member zod schema
- [x] Member list with search, status filter, pagination
- [x] Add member form
- [x] Edit member form
- [x] Soft delete member with confirm dialog
- [x] Auto-generate member code
- [x] Assign membership plan to member
- [x] Renew membership
- [x] Record payment on assign/renew
- [x] Status auto-update when membership expires (`syncMemberStatuses()` on members, profile and memberships loads; no cron)
- [x] Member profile page with tabs (overview, memberships, attendance, payments)
- [x] Expiring soon list (next 7 days): `/members?status=expiring`, summary card on `/memberships`

## Phase 4: Employees

- [x] Employee zod schema
- [x] Employee list with search, status filter, pagination
- [x] Add employee form
- [x] Edit employee form
- [x] Soft delete employee with confirm dialog
- [x] Auto-generate employee code
- [x] Employee profile page (details, attendance history, salary payouts; payouts are recorded in Phase 6)
- [x] Status change: active, on leave, terminated

## Phase 5: Attendance

- [x] Mark member present (search by name, phone or code); time of marking saved automatically
- [x] Block marking when no membership covers the day
- [x] One mark per member per day (unique index)
- [ ] Employee Present/Absent marking (check-in/check-out removed 2026-11-11 at the user's request); verify in the browser
- [ ] Remove a member's present mark; verify in the browser
- [x] Daily attendance view with date picker
- [ ] Monthly calendar view per person
- [ ] Past-day marking with edit log (needs `attendance:update`); verify in the browser
- [x] Attendance tabs: members and employees
- [x] Today's attendance summary cards

## Phase 6: Finance

- [x] Expense category CRUD (`/finance/categories`; delete only when unused)
- [x] Expense CRUD (amount, category, date, method, note)
- [x] Expense list with date range and category filters
- [x] Monthly budget per category
- [x] Budget vs spent progress bars
- [x] Warning state at 80 percent of budget
- [x] Payments list (member income)
- [x] Salary payout recording per employee per month
- [x] Monthly summary: income, expenses, net
- [x] Category breakdown chart
- [x] Income vs expense trend chart (last 6 months)

## Phase 7: Dashboard and polish

- [x] Dashboard stat cards (active members, today's check-ins, income, expenses)
- [x] Dashboard charts (income vs expense, attendance trend)
- [x] Recent activity list
- [x] Expiring memberships widget
- [x] Skeleton loaders on every list and page (`(dashboard)/loading.tsx` covers every route below it)
- [x] Empty state on every list
- [x] Error boundaries and not-found pages (`(dashboard)/error.tsx`, root `global-error.tsx`, root and dashboard `not-found.tsx`)
- [x] Toast feedback on every mutation
- [x] Mobile pass: every page at 360px (no horizontal overflow on 21 routes; all tap targets >= 40px)
- [x] Tablet pass: 768px (no horizontal overflow on 16 routes)
- [x] Dark mode check
- [x] Keyboard and focus check on forms and dialogs (logical tab order, visible focus ring, every control has an accessible name; dialogs use Radix focus trapping)
- [x] Seed demo data (`bun run db:seed-demo`: 30 members in every state, 4 staff, 30 days of visits, payouts, expenses, budgets)

## Phase 8: Docker and CI/CD

- [x] `/api/health` route with DB check
- [x] `.dockerignore`
- [x] Multi-stage `Dockerfile` (deps, builder, runner)
- [x] Run as non-root user in runner stage
- [x] Entrypoint runs `prisma migrate deploy` before starting the server
- [x] `HEALTHCHECK` in Dockerfile
- [x] `docker-compose.yml` for dev (app + postgres, named volumes for DB and uploads, healthcheck)
- [x] `docker-compose.prod.yml` for production
- [x] `.env.example` with all variable names
- [x] Test full stack locally with `docker compose up --build`
- [x] `.github/workflows/ci.yml`: install, lint, typecheck, prisma validate, build
- [x] Cache bun deps and Docker layers in CI
- [x] `.github/workflows/deploy.yml`: build image, push to GHCR with SHA tag
- [x] Deploy job: SSH to server, pull image, `compose up -d`
- [x] Post-deploy health check step
- [ ] Add GitHub Actions secrets (SSH key, host, env values) — **user**: see README "One-time setup"; also set repo workflow permissions to read/write and `DEPLOY_ENABLED=true`
- [x] Database backup job (pg_dump on a schedule)
- [x] Document rollback steps in README

## Phase 9: Hardening

- [ ] Audit: every server action has session + permission + validation
- [ ] Audit: all zod schemas re-validated on server
- [ ] Audit: indexes on filtered and sorted columns
- [ ] Audit: all lists paginated on the server
- [ ] Rate limit login
- [ ] Production env checklist
- [ ] First production deploy
- [ ] Write README with setup steps

---

## Notes

Add blockers and decisions here as they come up.

- 2026-10-27: Confirmed Next.js 16.4.3 is the latest stable. Docs updated for Next 16: `proxy.ts` replaces middleware, async request APIs, `PageProps` helpers from `next typegen`, Turbopack by default, `typedRoutes`, ESLint flat config. `cacheComponents` stays off for v1.
- 2026-10-27: Moved the plan to Prisma 7 (stable 7.10.x): `prisma-client` generator, `prisma.config.ts`, `@prisma/adapter-pg`. Check against the Prisma 7 docs when writing the schema.
- 2026-10-27: Auth.js v5 (`next-auth@beta`) supports Next 16 (peer range includes `^16`).- 2026-10-27: Local DB runs in Docker: container `wecaregymcrm-db` (postgres:18-alpine), database `wecaregymcrm_db`, user `wecaregym`, host port **5441** (bound to 127.0.0.1; 5432–5437 are taken by other projects on this machine), volume `wecaregymcrm_pgdata`. `docker-compose.yml` has only `db` for now; the `app` service comes with the Dockerfile in Phase 8. Postgres 18 mounts the volume at `/var/lib/postgresql`, not `/var/lib/postgresql/data`.
- 2026-10-27: shadcn style `radix-nova` (from your init) has no `form` component. Forms use react-hook-form `Controller` + shadcn `Field*` components instead. CLAUDE.md updated.
- 2026-10-27: Pinned `@tanstack/react-table` to v8 (v9 changed the API the shadcn data-table pattern uses). `cacheComponents` and `partialPrefetching` removed from next.config.
- 2026-10-27: Button, input and select heights raised to 40px below `md` (tap target rule); desktop keeps the compact shadcn sizes.
- 2026-10-27: Session JWT carries role + permissions for the proxy's optimistic check; `getCurrentUser()` reloads the user from the DB on every request so deactivation and permission changes apply immediately.
- 2026-10-27: Seed reads `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`. Local dev admin set to the credentials you chose (in `.env`). Use a strong password in production.
- 2026-10-27: Git workflow changed: work directly on `main`, commit per phase locally, the user pushes. No branches or PRs. Branch protection dropped from Phase 8.
- 2026-10-27: Route-level permission checks moved from `proxy.ts` to module layouts. JWT permissions go stale when an admin edits them, so the proxy now only checks sign-in and admin-only routes (roles never change); `requireAccess()` in each module layout reads fresh permissions from the DB. Verified: a newly granted permission works on the next page load without re-login; deactivation signs the user out on their next request.
- 2026-10-27: Test sub admin `frontdesk@wecaregym.test` (Front Desk preset) exists in the local DB. Reset its password from /admin if you want to sign in as it.
- 2026-10-27: Memberships store `endDate` exclusive (00:00 IST the day after the last valid day); UI shows `lastValidDay(endDate)`. A renewal is a new membership starting at the previous `endDate`; overlapping periods are rejected with the next valid start date. The plan price is snapshotted on `MemberMembership.price`; the amount actually paid goes to `Payment` (can differ for discounts).
- 2026-10-27: Member codes are `WG-0001`… taken from the newest member inside a transaction, retried on a unique clash. Phones are normalised to 10 digits (`+91`, `0`, spaces and dashes stripped) and unique across all members, including deleted ones.
- 2026-10-27: Test data in the local DB: members WG-0001 Rahul Verma (Monthly + upcoming Quarterly), WG-0002 Anita Desai (expiring in 5 days), WG-0003 Vikram Singh (soft-deleted).
- 2026-10-27: Removed `next-themes`: with React 19.3 its client-rendered inline <script> triggered a dev console error. The theme now follows the Next.js "preventing flash before hydration" guide: `THEME_SCRIPT` (`lib/theme-script.ts`) runs in <head> via `InlineScript`, and `useTheme()` / `setTheme()` live in `lib/theme.ts` (useSyncExternalStore, hydration-safe, follows the OS when set to System). Same localStorage key as before, so saved choices carry over.
- 2026-10-27: Member photos (optional): resized to 512px square in the browser, checked by magic bytes on the server (max 900 KB), stored in `UPLOAD_DIR` (default `./storage/uploads`, gitignored) and served by `/api/uploads/members/[file]` only to staff with `members:read`. **Phase 8: mount a named volume at `UPLOAD_DIR` in both compose files, and include it in backups.**
- 2026-10-27: Member profile redesigned: sticky profile card (photo editor, code/since/mobile, Call/WhatsApp/Email, renew, edit, more menu) beside a membership status card with progress and expiry warning, stat tiles, and tabs. `react-icons` added for the WhatsApp logo (approved exception in CLAUDE.md).
- 2026-10-27: Employees: codes `EMP-0001`…, designation from a preset list or a custom title, salary in paise, status changes from the profile (Terminated asks for confirmation), soft delete. Salary edits log before/after in the activity log. `PersonAvatar`, `ContactButtons` and `StatTiles` moved to `components/shared/` and are used by both profiles. `tenure()` gives whole-unit durations ("today", "26 days", "3 months").
- 2026-10-27: Test data: employee EMP-0001 Suresh Kumar (Yoga instructor, ₹20,000, active); EMP-0002 Meena Iyer (soft-deleted).
- 2026-10-27: Attendance: one open check-in per member is enforced by a Serializable transaction (5 simultaneous check-ins -> exactly 1 succeeds; tested). A partial unique index was rejected because Prisma's schema cannot express it and `migrate dev` would drop it. Open check-ins from earlier days are closed at 23:59:59 IST of that day when the attendance page loads or the member checks in again. Employee attendance is Present/Absent only (enum migrated). Still to verify in the browser: employee roster marking/check-in, corrections, and the profile calendars.
- 2026-10-27: Employee photos: uploads generalised to `/api/uploads/[kind]/[file]` (members, employees) with per-kind read permission. Test data: member WG-0004 Karan Mehta (no plan).
- 2026-10-27: Finance: income = membership payments; outgoings = expenses + salary payouts, grouped by the date money moved. Payroll is its own line ("Staff salaries"), not an expense category, so budgets cover expense categories only. Charts use validated colours: `--chart-1` income (blue), `--chart-2` expenses (orange); the 80% budget warning uses a separate `--warning` status token with icon + label. Budget setting via the dialog was not clicked through in the browser (display, warning and over-budget states verified with sample data).
- 2026-10-27: Sample finance data (notes say "Sample data"): 26 expenses over 6 months, 4 budgets this month, 5 past payments for Rahul, Suresh paid for Sep and Oct.
- 2026-10-27: Dashboard sections show only with the matching permission (members, attendance, finance; recent activity is admin-only). Small buttons, tabs and inline row links are 40px+ on phones and keep compact sizes from `md`.
- 2026-10-27: Settings page built (it was in the plan's routes but missing from this checklist): gym profile (name shown in the sidebar, phone, email, address; editable with `settings:update`) and shortcuts. New `/account` page for every signed-in user (their access, change own password with the current one), linked from the user menu. `createAction` accepts `permission: "SIGNED_IN"` for actions on the caller's own account only.
- 2026-10-27: Docker verified locally: image builds in ~3.5 min (556 MB), starts healthy, applies migrations on start, runs as uid 1001, app ~96 MB RAM (limit 512 MB), photo upload works into the `uploads` volume. Build stages run on node:24-slim with the bun binary copied from oven/bun (next and prisma CLIs need Node). Backups: `backup` sidecar in the prod compose (nightly pg_dump + uploads tarball, 14-day retention). Deploy job is gated by repo variable `DEPLOY_ENABLED`. Preflight FAIL to fix by the user: repo default workflow permissions are read-only (command in README).
- 2026-11-11: Attendance simplified to Present/Absent at the user's request. Check-in/check-out, "In the gym now", time corrections and the employee note were removed; each row now stores `markedAt` (set by the server). Migration `20261111120000_attendance_mark_only` kept the earliest visit per member per day (no duplicates in dev data; 257 member and 105 staff rows kept). Old staff rows without a check-in time got `markedAt` = midnight UTC of the day (shows as 05:30 AM). Pages render (curl as admin). Mark/unmark clicks are not browser-tested yet: the Chrome extension was not connected.
- 2026-11-11: Attendance marks made more visible: new `--success` theme token (green, light and dark). Staff rows get a coloured left bar and tint, a status line with icon and time, and the selected Present/Absent button turns solid green/red with an icon (optimistic update). Member present list uses the same green style.
- 2026-11-11: Profile attendance uses the same colours: calendar days solid green (present) / red (absent) with a "Not marked" legend; employee history rows get the coloured bar, tint and an `AttendanceStatusPill` (icon + label). `ATTENDANCE_STATUS_VARIANT` removed.
- 2026-11-11: Employee attendance history lists every day of the last 31 (from the join date if later), with "Not marked" for days without a record, so gaps no longer look like Present. "Last present" now queries the latest PRESENT row directly. Note: the Sep 28 to Oct 27 rows are demo seed data (`db:seed-demo`).
- 2026-11-11: Production domain is `progyms.co.in`: `.env.example` and README deploy steps updated (DNS, Caddy/nginx examples that pass `Host`, 5 MB body limit for photos). Added `robots.txt` that disallows all crawling (private CRM).
- 2026-11-11: Production setup on the shared VPS: `/var/www/wecaregymcrm` (compose + `.env` with secrets generated on the server), nginx site `docker/nginx/progyms.conf` with a certbot certificate for progyms.co.in + www, app on 127.0.0.1:3010. Preflight: no name/port collisions, memory limits OK. Deploy job now pulls with its own short-lived `GITHUB_TOKEN` in a per-project `DOCKER_CONFIG` (no `GHCR_PULL_TOKEN`).
- 2026-11-11: LIVE at https://progyms.co.in. First deploy was manual (image `9fbbab6` built locally for amd64, loaded on the VPS, `docker compose up`), because the GitHub access script (workflow permissions, default branch -> main, deploy key + production secrets, DEPLOY_ENABLED) has not been run yet; until then pushes do not deploy. Admin seeded through an SSH tunnel; default plans and expense categories created. Health, login and dashboard pages verified over HTTPS.
- 2026-11-18: Rebranded the UI to **Pro Gyms** (https://progyms.co.in). Name and URL live in `src/lib/brand.ts` (metadata, login, sidebar/settings fallbacks). Migration `rebrand_pro_gyms` changes the `GymSettings.name` default and renames a stored "WeCare Gym" on deploy. Infra names (containers, volume, DB, GHCR image, `/var/www/wecaregymcrm`) deliberately still say wecare.
