"use client"

import { useOptimistic, useTransition } from "react"
import Link from "next/link"
import { CheckIcon, CircleDashedIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { markEmployeeAttendance } from "@/actions/attendance"
import { ListPagination } from "@/components/shared/list-pagination"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AttendanceStatus } from "@/generated/prisma/enums"
import { ATTENDANCE_STATUS_LABELS } from "@/lib/constants"
import { formatTime } from "@/lib/format"

export type RosterRow = {
  employeeId: string
  name: string
  designation: string
  photoUrl: string | null
  onLeaveStatus: boolean
  status: AttendanceStatus | null
  /** ISO time the mark was saved. */
  markedAt: string | null
  editedBy: string | null
}

const STATUS_UI: Record<
  AttendanceStatus,
  { icon: typeof CheckIcon; row: string; text: string; on: string }
> = {
  PRESENT: {
    icon: CheckIcon,
    row: "border-l-success bg-success/5",
    text: "text-success",
    on: "data-[state=on]:border-success data-[state=on]:bg-success data-[state=on]:text-success-foreground data-[state=on]:hover:bg-success/90",
  },
  ABSENT: {
    icon: XIcon,
    row: "border-l-destructive bg-destructive/5",
    text: "text-destructive",
    on: "data-[state=on]:border-destructive data-[state=on]:bg-destructive data-[state=on]:text-white data-[state=on]:hover:bg-destructive/90",
  },
}

function StatusLine({ status, markedAt, pending }: { status: AttendanceStatus | null; markedAt: string | null; pending: boolean }) {
  if (!status) {
    return (
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <CircleDashedIcon className="size-4" />
        Not marked yet
      </p>
    )
  }
  const { icon: Icon, text } = STATUS_UI[status]
  return (
    <p className={cn("flex items-center gap-1.5 text-sm font-medium", text)} data-numeric>
      {pending ? <Spinner className="size-4" /> : <Icon className="size-4" />}
      {ATTENDANCE_STATUS_LABELS[status]}
      {!pending && markedAt && (
        <span className="font-normal text-muted-foreground">· marked at {formatTime(markedAt)}</span>
      )}
    </p>
  )
}

function RosterItem({
  row,
  date,
  canMark,
}: {
  row: RosterRow
  date: string
  canMark: boolean
}) {
  const [pending, startTransition] = useTransition()
  const [status, setOptimisticStatus] = useOptimistic(row.status)

  function mark(next: AttendanceStatus) {
    startTransition(async () => {
      setOptimisticStatus(next)
      const result = await markEmployeeAttendance({ employeeId: row.employeeId, date, status: next })
      if (result.success) toast.success(`${row.name} marked ${ATTENDANCE_STATUS_LABELS[next].toLowerCase()}`)
      else toast.error(result.error)
    })
  }

  return (
    <li
      className={cn(
        "flex flex-col gap-3 border-l-4 border-l-transparent p-3 transition-colors md:flex-row md:items-center",
        status && STATUS_UI[status].row,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="md" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/employees/${row.employeeId}`}
              className="-my-2.5 inline-block max-w-full truncate py-2.5 align-bottom font-medium hover:underline"
            >
              {row.name}
            </Link>
            <span className="truncate text-sm text-muted-foreground">{row.designation}</span>
            {row.onLeaveStatus && <Badge variant="secondary">On leave</Badge>}
            {row.editedBy && <Badge variant="outline">Edited by {row.editedBy}</Badge>}
          </div>
          <StatusLine status={status} markedAt={row.markedAt} pending={pending} />
        </div>
      </div>

      {canMark && (
        <ToggleGroup
          type="single"
          variant="outline"
          value={status ?? ""}
          disabled={pending}
          onValueChange={(value) => {
            if (!value || value === status) return
            mark(value as AttendanceStatus)
          }}
          aria-label={`Attendance for ${row.name}`}
          className="w-full md:w-auto"
        >
          {Object.values(AttendanceStatus).map((s) => {
            const Icon = STATUS_UI[s].icon
            return (
              <ToggleGroupItem key={s} value={s} className={cn("h-10 flex-1 px-4 md:flex-none", STATUS_UI[s].on)}>
                <Icon />
                {ATTENDANCE_STATUS_LABELS[s]}
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
      )}
    </li>
  )
}

export function EmployeeRoster({
  rows,
  date,
  isToday,
  canMark,
  total,
  page,
  pageSize,
}: {
  rows: RosterRow[]
  date: string
  isToday: boolean
  canMark: boolean
  total: number
  page: number
  pageSize: number
}) {
  return (
    <div className="flex flex-col gap-4">
      {!isToday && !canMark && (
        <p className="text-sm text-muted-foreground">Editing past days needs the attendance edit permission.</p>
      )}
      <ul className="divide-y overflow-hidden rounded-lg border">
        {rows.map((row) => (
          <RosterItem
            key={row.employeeId}
            row={row}
            date={date}
            canMark={canMark}
          />
        ))}
      </ul>
      <ListPagination total={total} page={page} pageSize={pageSize} />
    </div>
  )
}
