import { z } from "zod"

import { dateString, id, optionalText, paymentMethod, rupees } from "@/schemas/common"

function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
}

const pastDate = dateString.refine((v) => v <= todayIST(), "Date cannot be in the future")
const positiveRupees = rupees.refine((v) => v > 0, "Enter an amount above zero")
const year = z.number().int().min(2000).max(2100)
const month = z.number().int().min(1).max(12)

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(40),
})
export type CategoryInput = z.input<typeof categorySchema>
export const updateCategorySchema = categorySchema.extend({ id })

export const expenseSchema = z.object({
  categoryId: z.string({ error: "Choose a category" }).min(1, "Choose a category"),
  amount: positiveRupees,
  date: pastDate,
  method: paymentMethod,
  note: optionalText(200),
})
export type ExpenseInput = z.input<typeof expenseSchema>
export const updateExpenseSchema = expenseSchema.extend({ id })

export const budgetSchema = z.object({
  categoryId: id,
  year,
  month,
  /** 0 removes the budget. */
  amount: rupees,
})
export type BudgetInput = z.input<typeof budgetSchema>

export const copyBudgetsSchema = z.object({ year, month })

export const salaryPayoutSchema = z.object({
  employeeId: id,
  year,
  month,
  amount: positiveRupees,
  method: paymentMethod,
  paidAt: pastDate,
  note: optionalText(200),
})
export type SalaryPayoutInput = z.input<typeof salaryPayoutSchema>

export const idSchema = z.object({ id })
