import "server-only"

import type { Prisma } from "@/generated/prisma/client"

const CODE_PREFIX = "EMP-"

/** Next employee code (EMP-0001, ...) based on the newest employee. */
export async function nextEmployeeCode(tx: Prisma.TransactionClient): Promise<string> {
  const latest = await tx.employee.findFirst({ orderBy: { createdAt: "desc" }, select: { employeeCode: true } })
  const last = latest ? Number(latest.employeeCode.replace(CODE_PREFIX, "")) : 0
  return `${CODE_PREFIX}${String((Number.isFinite(last) ? last : 0) + 1).padStart(4, "0")}`
}
