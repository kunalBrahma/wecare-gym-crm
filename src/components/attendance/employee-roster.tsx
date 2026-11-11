"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { markEmployeeAttendance } from "@/actions/attendance"
import { ListPagination } from "@/components/shared/list-pagination"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AttendanceStatus } from "@/generated/prisma/enums"
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUS_VARIANT } from "@/lib/constants"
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

function RosterItem({
  row,
  date,
  canMark,
}: {
  row: RosterRow
  date: string
  canMark: boolean
}) {
  const [busy, setBusy] = useState(false)

  async function mark(status: AttendanceStatus) {
    setBusy(true)
    const result = await markEmployeeAttendance({ employeeId: row.employeeId, date, status })
    setBusy(false)
    if (result.success) toast.success(`${row.name}: ${ATTENDANCE_STATUS_LABELS[status]}`)
    else toast.error(result.error)
  }

  return (
    <li className="flex flex-col gap-3 p-3 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <PersonAvatar name={row.name} photoUrl={row.photoUrl} size="md" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/employees/${row.employeeId}`} className="-my-2.5 inline-block py-2.5 max-w-full truncate align-bottom font-medium hover:underline">
              {row.name}
            </Link>
            {row.onLeaveStatus && <Badge variant="secondary">On leave</Badge>}
            {row.editedBy && <Badge variant="outline">Edited by {row.editedBy}</Badge>}
          </div>
          <p className="truncate text-sm text-muted-foreground" data-numeric>
            {row.designation}
            {row.markedAt && ` · Marked at ${formatTime(row.markedAt)}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canMark ? (
          <ToggleGroup
            type="single"
            variant="outline"
            value={row.status ?? ""}
            disabled={busy}
            onValueChange={(value) => {
              if (!value || value === row.status) return
              void mark(value as AttendanceStatus)
            }}
            aria-label={`Attendance for ${row.name}`}
          >
            {Object.values(AttendanceStatus).map((s) => (
              <ToggleGroupItem key={s} value={s} className="h-10 px-3 md:h-9">
                {ATTENDANCE_STATUS_LABELS[s]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : row.status ? (
          <Badge variant={ATTENDANCE_STATUS_VARIANT[row.status]}>{ATTENDANCE_STATUS_LABELS[row.status]}</Badge>
        ) : (
          <Badge variant="outline">Not marked</Badge>
        )}
      </div>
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
      <ul className="divide-y rounded-lg border">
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
