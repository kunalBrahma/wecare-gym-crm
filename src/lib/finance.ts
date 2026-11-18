import "server-only"

import { MONTH_NAMES } from "@/lib/constants"
import { db } from "@/lib/db"
import { currentIstMonth, istMonthRange } from "@/lib/format"

export type FinanceMonth = { year: number; month: number; start: Date; end: Date; label: string; key: string }

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`
}

export function financeMonth(year: number, month: number): FinanceMonth {
  const normalized = new Date(Date.UTC(year, month - 1, 1))
  const y = normalized.getUTCFullYear()
  const m = normalized.getUTCMonth() + 1
  const { start, end } = istMonthRange(y, m)
  return { year: y, month: m, start, end, label: `${MONTH_NAMES[m - 1]} ${y}`, key: monthKey(y, m) }
}

/** `?month=yyyy-MM`, defaulting to (and never after) the current IST month. */
export function financeMonthFromParam(value: string | undefined): FinanceMonth {
  const now = currentIstMonth()
  const current = monthKey(now.year, now.month)
  const chosen = value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= current ? value : current
  const [year, month] = chosen.split("-").map(Number)
  return financeMonth(year, month)
}

export function currentMonthKey(): string {
  const now = currentIstMonth()
  return monthKey(now.year, now.month)
}

/**
 * Money in and out for one month. Membership payments are income; expenses
 * and salary payouts are outgoings. Grouped by the day money moved (paidAt /
 * expense date), so the numbers match the bank statement.
 */
export async function monthTotals(m: FinanceMonth) {
  const [income, expenses, payroll] = await Promise.all([
    db.payment.aggregate({ where: { paidAt: { gte: m.start, lt: m.end } }, _sum: { amount: true }, _count: true }),
    db.expense.aggregate({
      where: { deletedAt: null, date: { gte: m.start, lt: m.end } },
      _sum: { amount: true },
      _count: true,
    }),
    db.salaryPayout.aggregate({ where: { paidAt: { gte: m.start, lt: m.end } }, _sum: { amount: true }, _count: true }),
  ])
  const incomeTotal = income._sum.amount ?? 0
  const expenseTotal = expenses._sum.amount ?? 0
  const payrollTotal = payroll._sum.amount ?? 0
  return {
    income: incomeTotal,
    expenses: expenseTotal,
    payroll: payrollTotal,
    outgoing: expenseTotal + payrollTotal,
    net: incomeTotal - expenseTotal - payrollTotal,
    paymentCount: income._count,
    expenseCount: expenses._count,
    payoutCount: payroll._count,
  }
}

/** Spend per expense category for the month, plus payroll as its own line. Largest first. */
export async function categoryBreakdown(m: FinanceMonth): Promise<{ name: string; amount: number }[]> {
  const [byCategory, categories, payroll] = await Promise.all([
    db.expense.groupBy({
      by: ["categoryId"],
      where: { deletedAt: null, date: { gte: m.start, lt: m.end } },
      _sum: { amount: true },
    }),
    db.expenseCategory.findMany({ select: { id: true, name: true } }),
    db.salaryPayout.aggregate({ where: { paidAt: { gte: m.start, lt: m.end } }, _sum: { amount: true } }),
  ])
  const names = new Map(categories.map((c) => [c.id, c.name]))
  const rows = byCategory.map((row) => ({ name: names.get(row.categoryId) ?? "Unknown", amount: row._sum.amount ?? 0 }))
  if (payroll._sum.amount) rows.push({ name: "Staff salaries", amount: payroll._sum.amount })
  return rows.filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount)
}

/** Income and outgoings for the `count` months ending at `last`. */
export async function monthlyTrend(last: FinanceMonth, count = 6) {
  const months = Array.from({ length: count }, (_, i) => financeMonth(last.year, last.month - (count - 1 - i)))
  return Promise.all(
    months.map(async (m) => {
      const totals = await monthTotals(m)
      return { month: MONTH_NAMES[m.month - 1], label: m.label, income: totals.income, expenses: totals.outgoing }
    }),
  )
}

/** Budget and spend for every category in the month. */
export async function budgetStatus(m: FinanceMonth) {
  const [categories, budgets, spent] = await Promise.all([
    db.expenseCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.budget.findMany({ where: { year: m.year, month: m.month }, select: { categoryId: true, amount: true } }),
    db.expense.groupBy({
      by: ["categoryId"],
      where: { deletedAt: null, date: { gte: m.start, lt: m.end } },
      _sum: { amount: true },
    }),
  ])
  const budgetBy = new Map(budgets.map((b) => [b.categoryId, b.amount]))
  const spentBy = new Map(spent.map((s) => [s.categoryId, s._sum.amount ?? 0]))
  return categories.map((c) => {
    const budget = budgetBy.get(c.id) ?? null
    const used = spentBy.get(c.id) ?? 0
    return {
      categoryId: c.id,
      name: c.name,
      budget,
      spent: used,
      percent: budget ? Math.round((used / budget) * 100) : null,
    }
  })
}

export const BUDGET_WARNING_PERCENT = 80
