import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { EmployeeForm } from "@/components/employees/employee-form"
import { PageHeader } from "@/components/shared/page-header"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { toDateInput, toRupees } from "@/lib/format"
import { photoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Edit employee" }

export default async function EditEmployeePage(props: PageProps<"/employees/[id]/edit">) {
  await requireAccess("employees:update")
  const { id } = await props.params
  const employee = await db.employee.findFirst({ where: { id, deletedAt: null } })
  if (!employee) notFound()

  return (
    <>
      <PageHeader title={`Edit ${employee.name}`} description={employee.employeeCode} />
      <EmployeeForm
        employeeId={employee.id}
        photoUrl={photoUrl("employees", employee.photo)}
        defaultValues={{
          name: employee.name,
          phone: employee.phone,
          email: employee.email ?? "",
          designation: employee.designation,
          salary: toRupees(employee.salary),
          joinedAt: toDateInput(employee.joinedAt),
          address: employee.address ?? "",
        }}
      />
    </>
  )
}
