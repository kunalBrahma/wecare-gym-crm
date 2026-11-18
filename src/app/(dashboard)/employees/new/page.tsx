import type { Metadata } from "next"

import { EmployeeForm } from "@/components/employees/employee-form"
import { PageHeader } from "@/components/shared/page-header"
import { requireAccess } from "@/lib/dal"
import { toDateInput } from "@/lib/format"

export const metadata: Metadata = { title: "Add employee" }

export default async function NewEmployeePage() {
  await requireAccess("employees:create")
  return (
    <>
      <PageHeader title="Add employee" description="An employee code is assigned automatically." />
      <EmployeeForm
        defaultValues={{
          name: "",
          phone: "",
          email: "",
          designation: "",
          salary: Number.NaN,
          joinedAt: toDateInput(new Date()),
          address: "",
        }}
      />
    </>
  )
}
