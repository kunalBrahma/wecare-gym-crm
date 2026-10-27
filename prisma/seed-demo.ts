/**
 * Demo data for local development and screenshots: members in every
 * membership state, staff with attendance and payouts, visits for the last
 * 30 days, and six months of expenses and budgets.
 *
 *   bun run db:seed-demo
 *
 * Refuses to run in production. Skips any part that already has data, so it
 * is safe to run more than once. Run `bunx prisma db seed` first (admin, plans,
 * categories).
 */
import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "../src/generated/prisma/client"
import { addDays, currentIstMonth, istDateOnly, istStartOfDay, toIST } from "../src/lib/format"

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo data in production.")
  process.exit(1)
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

// Deterministic randomness so every run produces the same data.
let seed = 20261027
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1))

const FIRST = ["Aarav", "Vivaan", "Aditya", "Ishaan", "Kabir", "Rohan", "Arjun", "Sai", "Reyansh", "Dhruv",
  "Ananya", "Diya", "Saanvi", "Aadhya", "Kavya", "Myra", "Riya", "Neha", "Pooja", "Sneha", "Meera", "Tara"]
const LAST = ["Sharma", "Verma", "Gupta", "Iyer", "Nair", "Reddy", "Patel", "Singh", "Das", "Bose", "Menon",
  "Kulkarni", "Joshi", "Rao", "Chopra", "Mehta"]

const now = new Date()
const todayIst = toIST(now)
const today = istStartOfDay(todayIst.getFullYear(), todayIst.getMonth(), todayIst.getDate())

function code(prefix: string, n: number) {
  return `${prefix}${String(n).padStart(4, "0")}`
}

async function nextNumber(latest: string | undefined, prefix: string) {
  return latest ? Number(latest.replace(prefix, "")) + 1 : 1
}

async function seedEmployees() {
  if ((await db.employee.count({ where: { deletedAt: null } })) >= 4) return console.info("employees: skipped")
  const latest = await db.employee.findFirst({ orderBy: { createdAt: "desc" }, select: { employeeCode: true } })
  let n = await nextNumber(latest?.employeeCode, "EMP-")
  const staff = [
    { name: "Vikas Thakur", designation: "Trainer", salary: 2500000 },
    { name: "Priyanka Rao", designation: "Personal trainer", salary: 3200000 },
    { name: "Deepak Yadav", designation: "Receptionist", salary: 1600000 },
    { name: "Lakshmi Devi", designation: "Cleaner", salary: 1100000 },
  ]
  const { year, month } = currentIstMonth()
  for (const s of staff) {
    const employee = await db.employee.create({
      data: {
        ...s,
        employeeCode: code("EMP-", n++),
        phone: `7${String(between(100000000, 999999999))}`,
        joinedAt: addDays(today, -between(120, 700)),
      },
    })
    for (let back = 29; back >= 0; back--) {
      const day = addDays(today, -back)
      if (toIST(day).getDay() === 0) continue // closed on Sundays
      const present = rand() > 0.08
      const checkIn = new Date(day.getTime() + (6 * 60 + between(0, 40)) * 60_000)
      await db.employeeAttendance.create({
        data: {
          employeeId: employee.id,
          date: istDateOnly(day),
          status: present ? "PRESENT" : "ABSENT",
          checkIn: present ? checkIn : null,
          checkOut: present && back > 0 ? new Date(checkIn.getTime() + between(480, 540) * 60_000) : null,
        },
      })
    }
    for (let back = 3; back >= 1; back--) {
      const d = new Date(Date.UTC(year, month - 1 - back, 1))
      await db.salaryPayout.create({
        data: {
          employeeId: employee.id,
          year: d.getUTCFullYear(),
          month: d.getUTCMonth() + 1,
          amount: s.salary,
          method: "BANK_TRANSFER",
          paidAt: istStartOfDay(year, month - back, between(1, 5)),
        },
      })
    }
  }
  console.info(`employees: ${staff.length} with attendance and payouts`)
}

async function seedMembers() {
  if ((await db.member.count({ where: { deletedAt: null } })) >= 20) return console.info("members: skipped")
  const plans = await db.membershipPlan.findMany({ where: { isActive: true } })
  if (plans.length === 0) throw new Error("No plans. Run `bunx prisma db seed` first.")
  const latest = await db.member.findFirst({ orderBy: { createdAt: "desc" }, select: { memberCode: true } })
  let n = await nextNumber(latest?.memberCode, "WG-")
  const usedPhones = new Set((await db.member.findMany({ select: { phone: true } })).map((m) => m.phone))

  const COUNT = 30
  for (let i = 0; i < COUNT; i++) {
    let phone: string
    do phone = `9${String(between(100000000, 999999999))}`
    while (usedPhones.has(phone))
    usedPhones.add(phone)

    // State mix: most active, some expiring this week, some expired, a few with no plan.
    const state = i < 18 ? "active" : i < 22 ? "expiring" : i < 27 ? "expired" : "none"
    const plan = pick(plans)
    const startOffset =
      state === "active" ? -between(0, Math.max(1, plan.durationDays - 10))
        : state === "expiring" ? -(plan.durationDays - between(1, 6))
          : -(plan.durationDays + between(5, 60))
    const start = addDays(today, startOffset)
    const end = addDays(start, plan.durationDays)

    const member = await db.member.create({
      data: {
        memberCode: code("WG-", n++),
        name: `${pick(FIRST)} ${pick(LAST)}`,
        phone,
        gender: pick(["MALE", "FEMALE"]),
        joinedAt: state === "none" ? addDays(today, -between(0, 20)) : start,
        status: state === "active" || state === "expiring" ? "ACTIVE" : state === "expired" ? "EXPIRED" : "INACTIVE",
      },
    })
    if (state === "none") continue

    const membership = await db.memberMembership.create({
      data: { memberId: member.id, planId: plan.id, startDate: start, endDate: end, price: plan.price },
    })
    await db.payment.create({
      data: {
        memberId: member.id,
        membershipId: membership.id,
        amount: plan.price,
        method: pick(["UPI", "UPI", "CASH", "CARD"] as const),
        paidAt: new Date(start.getTime() + between(9, 20) * 3_600_000),
      },
    })

    // Visits while the membership covered the day, within the last 30 days.
    for (let back = 29; back >= 0; back--) {
      const day = addDays(today, -back)
      if (day < start || day >= end || rand() < 0.45 || toIST(day).getDay() === 0) continue
      const morning = rand() < 0.6
      const checkIn = new Date(day.getTime() + ((morning ? 6 : 17) * 60 + between(0, 150)) * 60_000)
      if (checkIn > now) continue
      const checkOut = new Date(checkIn.getTime() + between(45, 100) * 60_000)
      await db.memberAttendance.create({
        data: { memberId: member.id, date: istDateOnly(day), checkIn, checkOut: checkOut > now ? null : checkOut },
      })
    }
  }
  console.info(`members: ${COUNT} with memberships, payments and visits`)
}

async function seedFinance() {
  if ((await db.expense.count()) >= 10) return console.info("expenses and budgets: skipped")
  const admin = await db.user.findFirst({ where: { role: "ADMIN" } })
  if (!admin) throw new Error("No admin. Run `bunx prisma db seed` first.")
  const cats = Object.fromEntries((await db.expenseCategory.findMany()).map((c) => [c.name, c.id]))
  const { year, month } = currentIstMonth()
  const monthly: [string, number, number][] = [
    ["Rent", 5, 45000], ["Electricity", 12, 9000], ["Water", 12, 1200], ["Internet", 2, 1499],
    ["Maintenance", 18, 3500], ["Cleaning supplies", 8, 2200],
  ]
  for (let back = 5; back >= 0; back--) {
    for (const [name, day, rupees] of monthly) {
      const date = istStartOfDay(year, month - 1 - back, day)
      if (!cats[name] || date > now) continue
      await db.expense.create({
        data: {
          categoryId: cats[name],
          amount: Math.round(rupees * (0.85 + rand() * 0.3)) * 100,
          date,
          method: pick(["UPI", "BANK_TRANSFER"] as const),
          createdById: admin.id,
        },
      })
    }
  }
  for (const [name, rupees] of [["Rent", 45000], ["Electricity", 9500], ["Maintenance", 3000], ["Marketing", 8000]] as const) {
    if (!cats[name]) continue
    await db.budget.upsert({
      where: { categoryId_month_year: { categoryId: cats[name], month, year } },
      create: { categoryId: cats[name], month, year, amount: rupees * 100 },
      update: {},
    })
  }
  console.info("expenses: 6 months, budgets: this month")
}

async function main() {
  await seedEmployees()
  await seedMembers()
  await seedFinance()
  console.info("Demo data ready.")
}

main()
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
