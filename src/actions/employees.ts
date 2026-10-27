"use server"

import type { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { ActionError, createAction } from "@/lib/action"
import { db } from "@/lib/db"
import { nextEmployeeCode } from "@/lib/employees"
import { EMPLOYEE_STATUS_LABELS } from "@/lib/constants"
import { dateInputToIST, toPaise } from "@/lib/format"
import {
  employeeIdSchema,
  employeeSchema,
  employeeStatusSchema,
  updateEmployeeSchema,
} from "@/schemas/employee"

function toData(input: z.output<typeof employeeSchema>) {
  return {
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    designation: input.designation,
    salary: toPaise(input.salary),
    joinedAt: dateInputToIST(input.joinedAt),
    address: input.address ?? null,
  }
}

async function assertPhoneFree(phone: string, exceptId?: string) {
  const existing = await db.employee.findUnique({
    where: { phone },
    select: { id: true, name: true, employeeCode: true, deletedAt: true },
  })
  if (!existing || existing.id === exceptId) return
  throw new ActionError(
    existing.deletedAt
      ? `This phone belongs to a deleted employee (${existing.employeeCode}).`
      : `This phone is already used by ${existing.name} (${existing.employeeCode}).`,
  )
}

export const createEmployee = createAction({
  permission: "employees:create",
  schema: employeeSchema,
  async handler(input) {
    await assertPhoneFree(input.phone)
    const data = toData(input)
    // Concurrent creates can race for the same code; retry on the unique clash.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await db.$transaction(async (tx) => {
          const employeeCode = await nextEmployeeCode(tx)
          return tx.employee.create({ data: { ...data, employeeCode }, select: { id: true, employeeCode: true } })
        })
      } catch (error) {
        const codeClash =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002" &&
          JSON.stringify(error.meta ?? {}).includes("employeeCode")
        if (!codeClash) throw error
      }
    }
    throw new ActionError("Could not assign an employee code. Please try again.")
  },
  log: (input, data) => ({
    action: "employee.create",
    entity: "employee",
    entityId: data.id,
    meta: { name: input.name, employeeCode: data.employeeCode },
  }),
  revalidate: ["/employees"],
})

export const updateEmployee = createAction({
  permission: "employees:update",
  schema: updateEmployeeSchema,
  async handler({ id, ...input }) {
    const employee = await db.employee.findFirst({ where: { id, deletedAt: null }, select: { salary: true } })
    if (!employee) throw new ActionError("Employee not found.")
    await assertPhoneFree(input.phone, id)
    await db.employee.update({ where: { id }, data: toData(input) })
    return { previousSalary: employee.salary }
  },
  log: (input, data) => ({
    action: "employee.update",
    entity: "employee",
    entityId: input.id,
    meta: {
      name: input.name,
      ...(data.previousSalary !== toPaise(input.salary) && {
        salary: { before: data.previousSalary, after: toPaise(input.salary) },
      }),
    },
  }),
  revalidate: (input) => ["/employees", `/employees/${input.id}`],
})

export const setEmployeeStatus = createAction({
  permission: "employees:update",
  schema: employeeStatusSchema,
  async handler({ id, status }) {
    const result = await db.employee.updateMany({ where: { id, deletedAt: null }, data: { status } })
    if (result.count === 0) throw new ActionError("Employee not found.")
    return { label: EMPLOYEE_STATUS_LABELS[status] }
  },
  log: (input) => ({ action: "employee.status", entity: "employee", entityId: input.id, meta: { status: input.status } }),
  revalidate: (input) => ["/employees", `/employees/${input.id}`],
})

export const deleteEmployee = createAction({
  permission: "employees:delete",
  schema: employeeIdSchema,
  async handler({ id }) {
    const result = await db.employee.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })
    if (result.count === 0) throw new ActionError("Employee not found.")
  },
  log: (input) => ({ action: "employee.delete", entity: "employee", entityId: input.id }),
  revalidate: ["/employees"],
})
