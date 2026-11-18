import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"

import { PrismaClient } from "../src/generated/prisma/client"

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})

const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Water",
  "Equipment",
  "Maintenance",
  "Cleaning supplies",
  "Marketing",
  "Salaries",
  "Internet",
  "Miscellaneous",
]

const PLANS = [
  { name: "Monthly", durationDays: 30, price: 150000, description: "Full gym access for one month" },
  { name: "Quarterly", durationDays: 90, price: 400000, description: "Three months, save over monthly" },
  { name: "Annual", durationDays: 365, price: 1400000, description: "Twelve months, best value" },
]

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@progyms.co.in").toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!password || password.length < 8) {
    throw new Error("Set SEED_ADMIN_PASSWORD (at least 8 characters) in .env before seeding.")
  }

  const existing = await db.user.findUnique({ where: { email } })
  if (!existing) {
    await db.user.create({
      data: {
        name: process.env.SEED_ADMIN_NAME ?? "Gym Admin",
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: "ADMIN",
        permissions: [],
      },
    })
    console.info(`Created admin ${email}`)
  } else {
    console.info(`Admin ${email} already exists, left unchanged`)
  }

  await db.gymSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } })

  for (const name of EXPENSE_CATEGORIES) {
    await db.expenseCategory.upsert({ where: { name }, update: {}, create: { name } })
  }

  if ((await db.membershipPlan.count()) === 0) {
    await db.membershipPlan.createMany({ data: PLANS })
  }

  console.info("Seed complete")
}

main()
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
