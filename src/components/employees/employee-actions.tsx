"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckIcon, ChevronDownIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { deleteEmployee, setEmployeeStatus } from "@/actions/employees"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { EmployeeStatus } from "@/generated/prisma/enums"
import { EMPLOYEE_STATUS_LABELS } from "@/lib/constants"

const STATUSES = Object.values(EmployeeStatus)

export function EmployeeActions({
  employeeId,
  employeeName,
  status,
  canEdit,
  canDelete,
}: {
  employeeId: string
  employeeName: string
  status: EmployeeStatus
  canEdit: boolean
  canDelete: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirm, setConfirm] = useState<"terminate" | "delete" | null>(null)

  function changeStatus(next: EmployeeStatus) {
    startTransition(async () => {
      const result = await setEmployeeStatus({ id: employeeId, status: next })
      if (result.success) toast.success(`${employeeName} marked ${result.data.label.toLowerCase()}`)
      else toast.error(result.error)
    })
  }

  if (!canEdit && !canDelete) return null

  return (
    <div className="flex flex-col gap-2">
      {canEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="lg" className="w-full" disabled={pending}>
              {pending && <Spinner />}
              Status: {EMPLOYEE_STATUS_LABELS[status]}
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-(--radix-dropdown-menu-trigger-width)">
            <DropdownMenuLabel>Change status</DropdownMenuLabel>
            {STATUSES.map((s) => (
              <DropdownMenuItem
                key={s}
                disabled={s === status}
                variant={s === "TERMINATED" ? "destructive" : "default"}
                onSelect={() => (s === "TERMINATED" ? setConfirm("terminate") : changeStatus(s))}
              >
                {s === status ? <CheckIcon /> : <span className="size-4" />}
                {EMPLOYEE_STATUS_LABELS[s]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <div className="flex gap-2">
        {canEdit && (
          <Button variant="outline" className="flex-1" asChild>
            <Link href={`/employees/${employeeId}/edit`}>
              <PencilIcon />
              Edit
            </Link>
          </Button>
        )}
        {canDelete && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More actions">
                <EllipsisIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}>
                <Trash2Icon />
                Delete employee
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <ConfirmDialog
        open={confirm === "terminate"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Mark ${employeeName} as terminated?`}
        description="They stay in records and past payouts, but drop out of daily attendance. You can change the status back later."
        confirmLabel="Mark terminated"
        successMessage={`${employeeName} marked terminated`}
        onConfirm={() => setEmployeeStatus({ id: employeeId, status: "TERMINATED" })}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Delete ${employeeName}?`}
        description="The employee is removed from lists. Their attendance and salary payouts stay in reports."
        successMessage={`${employeeName} deleted`}
        onConfirm={async () => {
          const result = await deleteEmployee({ id: employeeId })
          if (result.success) router.push("/employees")
          return result
        }}
      />
    </div>
  )
}
