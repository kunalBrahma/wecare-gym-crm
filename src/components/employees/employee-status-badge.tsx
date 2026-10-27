import { Badge } from "@/components/ui/badge"
import type { EmployeeStatus } from "@/generated/prisma/enums"
import { EMPLOYEE_STATUS_LABELS, EMPLOYEE_STATUS_VARIANT } from "@/lib/constants"

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  return <Badge variant={EMPLOYEE_STATUS_VARIANT[status]}>{EMPLOYEE_STATUS_LABELS[status]}</Badge>
}
