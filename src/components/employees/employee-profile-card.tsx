import { EmployeeActions } from "@/components/employees/employee-actions"
import { EmployeeStatusBadge } from "@/components/employees/employee-status-badge"
import { ContactButtons, formatMobile } from "@/components/shared/contact-buttons"
import { PhotoEditor } from "@/components/shared/photo-editor"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { EmployeeStatus } from "@/generated/prisma/enums"
import { formatDate } from "@/lib/format"

export function EmployeeProfileCard({
  employee,
  photoUrl,
  canEdit,
  canDelete,
}: {
  employee: {
    id: string
    name: string
    employeeCode: string
    designation: string
    phone: string
    email: string | null
    status: EmployeeStatus
    joinedAt: Date
  }
  photoUrl: string | null
  canEdit: boolean
  canDelete: boolean
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-4 text-center">
          <PhotoEditor kind="employee" ownerId={employee.id} name={employee.name} photoUrl={photoUrl} canEdit={canEdit} />
          <div className="flex flex-col items-center gap-1.5">
            <h2 className="text-2xl font-semibold">{employee.name}</h2>
            <p className="text-muted-foreground">{employee.designation}</p>
            <EmployeeStatusBadge status={employee.status} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border text-center">
          <div className="bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Employee code</dt>
            <dd className="font-mono text-sm font-medium">{employee.employeeCode}</dd>
          </div>
          <div className="bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Joined</dt>
            <dd className="text-sm font-medium">{formatDate(employee.joinedAt, "dd MMM yyyy")}</dd>
          </div>
          <div className="col-span-2 bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">Mobile</dt>
            <dd className="text-base font-medium" data-numeric>
              {formatMobile(employee.phone)}
            </dd>
          </div>
        </dl>

        <ContactButtons phone={employee.phone} email={employee.email} />

        {(canEdit || canDelete) && (
          <>
            <Separator />
            <EmployeeActions
              employeeId={employee.id}
              employeeName={employee.name}
              status={employee.status}
              canEdit={canEdit}
              canDelete={canDelete}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}
