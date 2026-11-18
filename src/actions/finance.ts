"use server"

import { ActionError, createAction } from "@/lib/action"
import { MONTH_NAMES } from "@/lib/constants"
import { db } from "@/lib/db"
import { dateInputToIST, toPaise } from "@/lib/format"
import {
  budgetSchema,
  categorySchema,
  copyBudgetsSchema,
  expenseSchema,
  idSchema,
  salaryPayoutSchema,
  updateCategorySchema,
  updateExpenseSchema,
} from "@/schemas/finance"

async function assertCategoryNameFree(name: string, exceptId?: string) {
  const existing = await db.expenseCategory.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  })
  if (existing && existing.id !== exceptId) throw new ActionError("A category with that name already exists.")
}

export const createCategory = createAction({
  permission: "finance:create",
  schema: categorySchema,
  async handler({ name }) {
    await assertCategoryNameFree(name)
    return db.expenseCategory.create({ data: { name }, select: { id: true } })
  },
  log: (input, data) => ({ action: "category.create", entity: "category", entityId: data.id, meta: { name: input.name } }),
  revalidate: ["/finance", "/finance/categories", "/finance/expenses", "/finance/budgets"],
})

export const updateCategory = createAction({
  permission: "finance:update",
  schema: updateCategorySchema,
  async handler({ id, name }) {
    await assertCategoryNameFree(name, id)
    await db.expenseCategory.update({ where: { id }, data: { name } })
  },
  log: (input) => ({ action: "category.update", entity: "category", entityId: input.id, meta: { name: input.name } }),
  revalidate: ["/finance", "/finance/categories", "/finance/expenses", "/finance/budgets"],
})

export const deleteCategory = createAction({
  permission: "finance:delete",
  schema: idSchema,
  async handler({ id }) {
    const used = await db.expense.count({ where: { categoryId: id } })
    if (used > 0) throw new ActionError("This category has expenses. Move or delete them first.")
    await db.$transaction([
      db.budget.deleteMany({ where: { categoryId: id } }),
      db.expenseCategory.delete({ where: { id } }),
    ])
  },
  log: (input) => ({ action: "category.delete", entity: "category", entityId: input.id }),
  revalidate: ["/finance", "/finance/categories", "/finance/budgets"],
})

export const createExpense = createAction({
  permission: "finance:create",
  schema: expenseSchema,
  async handler(input, { user }) {
    return db.expense.create({
      data: {
        categoryId: input.categoryId,
        amount: toPaise(input.amount),
        date: dateInputToIST(input.date),
        method: input.method,
        note: input.note ?? null,
        createdById: user.id,
      },
      select: { id: true },
    })
  },
  log: (input, data) => ({
    action: "expense.create",
    entity: "expense",
    entityId: data.id,
    meta: { amount: toPaise(input.amount), date: input.date },
  }),
  revalidate: ["/finance", "/finance/expenses", "/finance/budgets"],
})

export const updateExpense = createAction({
  permission: "finance:update",
  schema: updateExpenseSchema,
  async handler({ id, ...input }) {
    const existing = await db.expense.findFirst({ where: { id, deletedAt: null }, select: { amount: true } })
    if (!existing) throw new ActionError("Expense not found.")
    await db.expense.update({
      where: { id },
      data: {
        categoryId: input.categoryId,
        amount: toPaise(input.amount),
        date: dateInputToIST(input.date),
        method: input.method,
        note: input.note ?? null,
      },
    })
    return { before: existing.amount }
  },
  log: (input, data) => ({
    action: "expense.update",
    entity: "expense",
    entityId: input.id,
    meta: { amount: { before: data.before, after: toPaise(input.amount) } },
  }),
  revalidate: ["/finance", "/finance/expenses", "/finance/budgets"],
})

export const deleteExpense = createAction({
  permission: "finance:delete",
  schema: idSchema,
  async handler({ id }) {
    const result = await db.expense.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })
    if (result.count === 0) throw new ActionError("Expense not found.")
  },
  log: (input) => ({ action: "expense.delete", entity: "expense", entityId: input.id }),
  revalidate: ["/finance", "/finance/expenses", "/finance/budgets"],
})

export const setBudget = createAction({
  permission: "finance:update",
  schema: budgetSchema,
  async handler({ categoryId, year, month, amount }) {
    const paise = toPaise(amount)
    if (paise === 0) {
      await db.budget.deleteMany({ where: { categoryId, year, month } })
      return { removed: true }
    }
    await db.budget.upsert({
      where: { categoryId_month_year: { categoryId, month, year } },
      create: { categoryId, year, month, amount: paise },
      update: { amount: paise },
    })
    return { removed: false }
  },
  log: (input) => ({
    action: "budget.set",
    entity: "category",
    entityId: input.categoryId,
    meta: { year: input.year, month: input.month, amount: toPaise(input.amount) },
  }),
  revalidate: ["/finance", "/finance/budgets"],
})

/** Copies last month's budgets into the given month, without overwriting budgets already set. */
export const copyPreviousBudgets = createAction({
  permission: "finance:update",
  schema: copyBudgetsSchema,
  async handler({ year, month }) {
    const prev = new Date(Date.UTC(year, month - 2, 1))
    const previous = await db.budget.findMany({
      where: { year: prev.getUTCFullYear(), month: prev.getUTCMonth() + 1 },
      select: { categoryId: true, amount: true },
    })
    if (previous.length === 0) {
      throw new ActionError(`No budgets were set for ${MONTH_NAMES[prev.getUTCMonth()]} ${prev.getUTCFullYear()}.`)
    }
    const result = await db.budget.createMany({
      data: previous.map((b) => ({ categoryId: b.categoryId, amount: b.amount, year, month })),
      skipDuplicates: true,
    })
    return { copied: result.count }
  },
  log: (input, data) => ({
    action: "budget.copy",
    entity: "budget",
    meta: { year: input.year, month: input.month, copied: data.copied },
  }),
  revalidate: ["/finance", "/finance/budgets"],
})

export const recordSalaryPayout = createAction({
  permission: "finance:create",
  schema: salaryPayoutSchema,
  async handler(input) {
    const employee = await db.employee.findFirst({
      where: { id: input.employeeId, deletedAt: null },
      select: { name: true },
    })
    if (!employee) throw new ActionError("Employee not found.")
    const existing = await db.salaryPayout.findUnique({
      where: { employeeId_month_year: { employeeId: input.employeeId, month: input.month, year: input.year } },
      select: { id: true },
    })
    if (existing) {
      throw new ActionError(`${employee.name} has already been paid for ${MONTH_NAMES[input.month - 1]} ${input.year}.`)
    }
    const payout = await db.salaryPayout.create({
      data: {
        employeeId: input.employeeId,
        year: input.year,
        month: input.month,
        amount: toPaise(input.amount),
        method: input.method,
        paidAt: dateInputToIST(input.paidAt),
        note: input.note ?? null,
      },
      select: { id: true },
    })
    return { id: payout.id, name: employee.name }
  },
  log: (input) => ({
    action: "salary.create",
    entity: "employee",
    entityId: input.employeeId,
    meta: { year: input.year, month: input.month, amount: toPaise(input.amount) },
  }),
  revalidate: (input) => ["/finance", "/finance/salaries", `/employees/${input.employeeId}`],
})

export const deleteSalaryPayout = createAction({
  permission: "finance:delete",
  schema: idSchema,
  async handler({ id }) {
    const payout = await db.salaryPayout.findUnique({
      where: { id },
      select: { employeeId: true, month: true, year: true, amount: true },
    })
    if (!payout) throw new ActionError("Payout not found.")
    await db.salaryPayout.delete({ where: { id } })
    return payout
  },
  log: (_input, data) => ({
    action: "salary.delete",
    entity: "employee",
    entityId: data.employeeId,
    meta: { year: data.year, month: data.month, amount: data.amount },
  }),
  revalidate: (_input, data) => ["/finance", "/finance/salaries", `/employees/${data.employeeId}`],
})
