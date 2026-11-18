import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon, UserCogIcon } from "lucide-react"

import { EmployeesTable } from "@/components/employees/employees-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchInput, SelectFilter } from "@/components/shared/url-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { EmployeeStatus } from "@/generated/prisma/enums"
import { EMPLOYEE_STATUS_LABELS } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { pageParams, param } from "@/lib/pagination"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Employees" }

const STATUS_VALUES = Object.values(EmployeeStatus)

export default async function EmployeesPage(props: PageProps<"/employees">) {
  const user = await requireAccess("employees:read")
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const q = param(searchParams, "q")
  const status = param(searchParams, "status")

  const where: Prisma.EmployeeWhereInput = {
    deletedAt: null,
    ...(status && (STATUS_VALUES as string[]).includes(status) && { status: status as EmployeeStatus }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q.replace(/\D/g, "") || q } },
        { employeeCode: { contains: q, mode: "insensitive" } },
        { designation: { contains: q, mode: "insensitive" } },
      ],
    }),
  }

  const [employees, total] = await Promise.all([
    db.employee.findMany({
      where,
      orderBy: [{ status: "asc" }, { name: "asc" }],
      skip,
      take,
      select: {
        id: true,
        employeeCode: true,
        name: true,
        phone: true,
        photo: true,
        designation: true,
        salary: true,
        status: true,
        joinedAt: true,
      },
    }),
    db.employee.count({ where }),
  ])

  const filtered = Boolean(q || status)
  const canCreate = can(user, "employees:create")

  return (
    <>
      <PageHeader title="Employees" description="Trainers, front desk and everyone else on staff.">
        {canCreate && (
          <Button asChild>
            <Link href="/employees/new">
              <PlusIcon />
              Add employee
            </Link>
          </Button>
        )}
      </PageHeader>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput placeholder="Search name, phone, code or role" />
        <SelectFilter
          label="Status"
          paramKey="status"
          allLabel="All statuses"
          options={STATUS_VALUES.map((value) => ({ value, label: EMPLOYEE_STATUS_LABELS[value] }))}
        />
      </div>

      {employees.length === 0 ? (
        <EmptyState
          icon={UserCogIcon}
          title={filtered ? "No matching employees" : "No employees yet"}
          description={filtered ? "Try a different search or filter." : "Add your staff to track attendance and salaries."}
        >
          {!filtered && canCreate && (
            <Button asChild>
              <Link href="/employees/new">
                <PlusIcon />
                Add employee
              </Link>
            </Button>
          )}
        </EmptyState>
      ) : (
        <EmployeesTable
          employees={employees.map(({ photo, ...e }) => ({
            ...e,
            photoUrl: photoUrl("employees", photo),
            joinedAt: e.joinedAt.toISOString(),
          }))}
          total={total}
          page={page}
          pageSize={pageSize}
        />
      )}
    </>
  )
}
