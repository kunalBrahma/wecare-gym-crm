"use client"

import { useState } from "react"
import Link from "next/link"
import { LogInIcon, LogOutIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { employeeCheckIn, employeeCheckOut, markEmployeeAttendance } from "@/actions/attendance"
import { CorrectEmployeeDialog } from "@/components/attendance/correct-employee-dialog"
import { ListPagination } from "@/components/shared/list-pagination"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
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
  checkIn: string | null
  checkOut: string | null
  checkInTime: string
  checkOutTime: string
  note: string | null
  editedBy: string | null
}

function RosterItem({
  row,
  date,
  dayLabel,
  isToday,
  canMark,
  canEdit,
}: {
  row: RosterRow
  date: string
  dayLabel: string
  isToday: boolean
  canMark: boolean
  canEdit: boolean
}) {
  const [busy, setBusy] = useState<string | null>(null)

  async function run(key: string, action: () => Promise<{ success: boolean; error?: string }>, done: string) {
    setBusy(key)
    const result = await action()
    setBusy(null)
    if (result.success) toast.success(done)
    else toast.error(result.error ?? "Something went wrong.")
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
            {row.checkIn && ` · ${formatTime(row.checkIn)} – ${row.checkOut ? formatTime(row.checkOut) : "on shift"}`}
            {row.note && ` · ${row.note}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canMark ? (
          <ToggleGroup
            type="single"
            variant="outline"
            value={row.status ?? ""}
            disabled={busy !== null}
            onValueChange={(value) => {
              if (!value || value === row.status) return
              const status = value as AttendanceStatus
              void run(
                "mark",
                () => markEmployeeAttendance({ employeeId: row.employeeId, date, status }),
                `${row.name}: ${ATTENDANCE_STATUS_LABELS[status]}`,
              )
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

        {isToday && canMark && !row.checkIn && row.status !== "ABSENT" && (
          <Button
            variant="outline"
            disabled={busy !== null}
            onClick={() => void run("in", () => employeeCheckIn({ employeeId: row.employeeId }), `${row.name} checked in`)}
          >
            {busy === "in" ? <Spinner /> : <LogInIcon />}
            Check in
          </Button>
        )}
        {isToday && canMark && row.checkIn && !row.checkOut && (
          <Button
            variant="outline"
            disabled={busy !== null}
            onClick={() => void run("out", () => employeeCheckOut({ employeeId: row.employeeId }), `${row.name} checked out`)}
          >
            {busy === "out" ? <Spinner /> : <LogOutIcon />}
            Check out
          </Button>
        )}
        {canEdit && (
          <CorrectEmployeeDialog
            name={row.name}
            dayLabel={dayLabel}
            defaults={{
              employeeId: row.employeeId,
              date,
              status: row.status ?? "PRESENT",
              checkIn: row.checkInTime,
              checkOut: row.checkOutTime,
              note: row.note ?? "",
            }}
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Edit attendance for ${row.name}`}>
                <PencilIcon />
              </Button>
            }
          />
        )}
      </div>
    </li>
  )
}

export function EmployeeRoster({
  rows,
  date,
  dayLabel,
  isToday,
  canMark,
  canEdit,
  total,
  page,
  pageSize,
}: {
  rows: RosterRow[]
  date: string
  dayLabel: string
  isToday: boolean
  canMark: boolean
  canEdit: boolean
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
            dayLabel={dayLabel}
            isToday={isToday}
            canMark={canMark}
            canEdit={canEdit}
          />
        ))}
      </ul>
      <ListPagination total={total} page={page} pageSize={pageSize} />
    </div>
  )
}
