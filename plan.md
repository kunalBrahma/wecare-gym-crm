# plan.md

Build plan for the Gym CRM. See `CLAUDE.md` for rules and `task.md` for the checklist.

## Goal

One dashboard to run a gym day to day: track who comes in (members and staff), manage employees, handle memberships and payments, control budget and expenses, and let the admin hand out limited access to sub admins.

## Users

| Role | What they do |
|------|--------------|
| Admin | Full access. Creates sub admins and sets their permissions. |
| Sub admin | Does only what the admin allows, for example front desk (attendance + members) or accounts (finance only). |

Members and employees are records in the system, not logins, for v1.

## Modules

1. **Auth**: login, logout, session, protected routes.
2. **Dashboard**: today's check-ins, active members, expiring memberships, monthly income vs expenses, recent activity.
3. **Members**: full CRUD, profile, membership history, attendance history, payments.
4. **Memberships**: plans (name, duration, price), assign to member, renew, expiry status.
5. **Employees**: full CRUD, role/designation, salary, join date, status, attendance history.
6. **Attendance**: employee and member check-in/check-out, daily view, calendar view, manual correction.
7. **Finance**: expenses, categories, monthly budgets, income from payments, monthly summary.
8. **Admin**: create/edit/deactivate sub admins, permission matrix, activity log.
9. **Settings**: gym profile, currency, expense categories, payment methods.

## Database schema (Prisma)

Starting point. Adjust during the build.

Prisma 7 notes:

- The generator is `prisma-client` (not `prisma-client-js`) and needs an explicit `output`. Import the client from `@/generated/prisma/client`.
- The connection URL is not set in `schema.prisma`. It goes in `prisma.config.ts`, which also holds the seed command. Prisma 7 does not auto-load `.env`, so the config imports `dotenv/config`.
- The client is created with a driver adapter: `new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })`.

```ts
// prisma.config.ts
import "dotenv/config"
import { defineConfig, env } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "bun prisma/seed.ts" },
  datasource: { url: env("DATABASE_URL") },
})
```

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum Role {
  ADMIN
  SUB_ADMIN
}

enum MemberStatus {
  ACTIVE
  EXPIRED
  FROZEN
  INACTIVE
}

enum EmployeeStatus {
  ACTIVE
  ON_LEAVE
  TERMINATED
}

enum AttendanceStatus {
  PRESENT
  ABSENT
}

enum PaymentMethod {
  CASH
  UPI
  CARD
  BANK_TRANSFER
}

model User {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  passwordHash String
  role         Role     @default(SUB_ADMIN)
  permissions  String[] // e.g. ["members:read", "members:create"]
  isActive     Boolean  @default(true)
  createdById  String?
  createdBy    User?    @relation("CreatedBy", fields: [createdById], references: [id])
  createdUsers User[]   @relation("CreatedBy")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  activityLogs ActivityLog[]
}

model Member {
  id            String       @id @default(cuid())
  memberCode    String       @unique
  name          String
  phone         String       @unique
  email         String?
  gender        String?
  dateOfBirth   DateTime?
  address       String?
  emergencyName  String?
  emergencyPhone String?
  status        MemberStatus @default(ACTIVE)
  joinedAt      DateTime     @default(now())
  deletedAt     DateTime?
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
  memberships   MemberMembership[]
  attendance    MemberAttendance[]
  payments      Payment[]

  @@index([status])
  @@index([deletedAt])
}

model MembershipPlan {
  id           String   @id @default(cuid())
  name         String
  durationDays Int
  price        Int      // paise
  description  String?
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  memberships  MemberMembership[]
}

model MemberMembership {
  id        String         @id @default(cuid())
  memberId  String
  planId    String
  member    Member         @relation(fields: [memberId], references: [id])
  plan      MembershipPlan @relation(fields: [planId], references: [id])
  startDate DateTime
  endDate   DateTime
  createdAt DateTime       @default(now())
  payments  Payment[]

  @@index([memberId])
  @@index([endDate])
}

model Payment {
  id           String           @id @default(cuid())
  memberId     String
  membershipId String?
  member       Member           @relation(fields: [memberId], references: [id])
  membership   MemberMembership? @relation(fields: [membershipId], references: [id])
  amount       Int              // paise
  method       PaymentMethod
  paidAt       DateTime         @default(now())
  note         String?

  @@index([paidAt])
}

model Employee {
  id          String         @id @default(cuid())
  employeeCode String        @unique
  name        String
  phone       String         @unique
  email       String?
  designation String         // trainer, receptionist, cleaner, manager
  salary      Int            // paise per month
  joinedAt    DateTime
  status      EmployeeStatus @default(ACTIVE)
  address     String?
  deletedAt   DateTime?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  attendance  EmployeeAttendance[]
  salaryPayouts SalaryPayout[]
}

model MemberAttendance {
  id         String    @id @default(cuid())
  memberId   String
  member     Member    @relation(fields: [memberId], references: [id])
  date       DateTime  @db.Date
  markedAt   DateTime  @default(now())
  editedById String?

  @@unique([memberId, date])
  @@index([date])
}

model EmployeeAttendance {
  id         String           @id @default(cuid())
  employeeId String
  employee   Employee         @relation(fields: [employeeId], references: [id])
  date       DateTime         @db.Date
  status     AttendanceStatus @default(PRESENT)
  markedAt   DateTime         @default(now())
  editedById String?

  @@unique([employeeId, date])
  @@index([date])
}

model SalaryPayout {
  id         String   @id @default(cuid())
  employeeId String
  employee   Employee @relation(fields: [employeeId], references: [id])
  month      Int
  year       Int
  amount     Int      // paise
  paidAt     DateTime @default(now())
  method     PaymentMethod

  @@unique([employeeId, month, year])
}

model ExpenseCategory {
  id       String    @id @default(cuid())
  name     String    @unique
  expenses Expense[]
  budgets  Budget[]
}

model Expense {
  id         String          @id @default(cuid())
  categoryId String
  category   ExpenseCategory @relation(fields: [categoryId], references: [id])
  amount     Int             // paise
  date       DateTime
  method     PaymentMethod
  note       String?
  receiptUrl String?
  createdById String
  deletedAt  DateTime?
  createdAt  DateTime        @default(now())

  @@index([date])
  @@index([categoryId])
}

model Budget {
  id         String          @id @default(cuid())
  categoryId String
  category   ExpenseCategory @relation(fields: [categoryId], references: [id])
  month      Int
  year       Int
  amount     Int             // paise

  @@unique([categoryId, month, year])
}

model ActivityLog {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  action    String   // "member.create", "expense.delete"
  entity    String
  entityId  String?
  createdAt DateTime @default(now())

  @@index([userId])
  @@index([createdAt])
}
```

## Permission matrix

Modules and actions the admin can toggle per sub admin.

| Module | read | create | update | delete |
|--------|------|--------|--------|--------|
| members | yes | yes | yes | yes |
| memberships | yes | yes | yes | yes |
| employees | yes | yes | yes | yes |
| attendance | yes | yes | yes | yes |
| finance | yes | yes | yes | yes |
| reports | yes | no | no | no |
| settings | yes | no | yes | no |

Admin-only, not configurable: creating sub admins, editing permissions, deleting users.

Optional presets in the UI to speed up setup: Front Desk, Accountant, Manager.

## Routes

```
/login
/                         dashboard
/members                  list + search + filters
/members/new
/members/[id]             profile, tabs: overview, memberships, attendance, payments
/members/[id]/edit
/memberships              plans list
/employees
/employees/new
/employees/[id]
/employees/[id]/edit
/attendance               tabs: members, employees
/finance                  summary
/finance/expenses
/finance/budgets
/finance/payments
/admin                    sub admin list
/admin/new
/admin/[id]               edit + permission matrix
/settings
/api/health               route handler, DB check
```

Route protection: `src/proxy.ts` (Next 16 renamed `middleware` to `proxy`). It matches every route except `/login`, `/api/health`, `/api/auth/*` and static assets. It reads the session and redirects to `/login` when there is none, or to `/` when the session lacks the route's `module:read` permission. It does not touch the DB.

Dynamic pages read params asynchronously, for example `export default async function Page(props: PageProps<"/members/[id]">) { const { id } = await props.params }`. List pages read filters and pagination from `await props.searchParams`.

## Layout

- Start from `bunx shadcn@latest add dashboard-01`.
- Sidebar items: Dashboard, Members, Employees, Attendance, Memberships, Finance, Admin, Settings. Hide items the user has no `read` permission for.
- Header: page title, search, theme toggle, user menu.
- List pages: `PageHeader` (title + primary action), filter bar, data table, pagination.
- Form pages: single column card on mobile, two columns from `lg`.

## shadcn components to install

```bash
bunx shadcn@latest add dashboard-01
bunx shadcn@latest add button input label form select checkbox switch textarea
bunx shadcn@latest add table dialog alert-dialog drawer sheet dropdown-menu
bunx shadcn@latest add tabs card badge avatar skeleton sonner tooltip
bunx shadcn@latest add calendar popover command pagination progress separator
bunx shadcn@latest add chart
```

## Build phases

**Phase 1: Foundation**
Project setup (move to `src/`, switch to bun, Next 16 config), shadcn init, dashboard-01 shell, Prisma 7 schema and config, migrations, seed script, Auth.js v5 login, `proxy.ts`, `can()` helper.

**Phase 2: Admin and access control**
Sub admin CRUD, permission matrix UI, permission enforcement in proxy, actions and UI, activity log.

**Phase 3: Members and memberships**
Plans CRUD, member CRUD, assign and renew membership, status auto-update on expiry, member profile page.

**Phase 4: Employees**
Employee CRUD, profile page, status handling.

**Phase 5: Attendance**
One Present/Absent mark per person per day (time saved automatically), daily and calendar views, past-day marking with edit log, duplicate guards. (Check-in/check-out was replaced on 2026-11-11.)

**Phase 6: Finance**
Categories, expenses CRUD, monthly budgets with progress, member payments, salary payouts, monthly summary and charts.

**Phase 7: Dashboard and polish**
Dashboard stats and charts, empty/loading/error states, mobile pass on every page, dark mode check, seed demo data.

**Phase 8: Docker and CI/CD**
Dockerfile (multi-stage), docker-compose for dev and prod, health route, GitHub Actions CI (lint, typecheck, prisma validate, build), deploy workflow (build, push to GHCR, deploy to server).

**Phase 9: Hardening**
Permission audit on every action, input validation audit, indexes, pagination check, production env review.

## Docker and CI/CD

**Containers**

| Service | Image | Notes |
|---------|-------|-------|
| app | built from `Dockerfile` (`node:24-slim` runner) | Next.js standalone output, non-root, runs `prisma migrate deploy` on start |
| db | `postgres` | named volume, healthcheck |

- `docker-compose.yml` for local dev, `docker-compose.prod.yml` for production.
- Local dev flow: run only `db` in Docker and `bun dev` on the host for fast reloads, or run the full stack with `docker compose up --build` to test the image.
- `/api/health` checks the DB and returns 200. Used by Docker and the deploy job.

**Pipeline (GitHub Actions)**

```
push          ->  ci.yml      lint, typecheck, prisma validate, build
push to main  ->  deploy.yml  build image, push to GHCR, SSH deploy, health check
```

**Environment variables**

```
DATABASE_URL
AUTH_SECRET
AUTH_URL
POSTGRES_USER
POSTGRES_PASSWORD
POSTGRES_DB
POSTGRES_PORT
AUTH_TRUST_HOST
```

Kept in a server `.env` and GitHub Actions secrets. `.env.example` documents the names only.

**Rollback**: images are tagged by commit SHA, so rolling back means pointing compose at the previous tag and running `up -d`.

## Out of scope for v1

Member and employee login portals, payment gateway, WhatsApp or SMS reminders, biometric or QR check-in, multi-branch support. Revisit after v1 ships.

## Open decisions

- Database host (local Postgres, Neon, Supabase).
- Receipt uploads: skip for v1 or use UploadThing/S3.
- Member check-in method at the front desk: search by name/phone, or member code.
- Deploy target: VPS with Docker Compose (assumed in the pipeline above), or a managed platform.
- Database backups: scheduled `pg_dump` to object storage, or managed Postgres backups.
- Staging environment: skip for v1 or add a second compose target.