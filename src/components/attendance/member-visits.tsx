"use client"

import { useState } from "react"
import Link from "next/link"
import { LogOutIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { deleteMemberAttendance, memberCheckOut } from "@/actions/attendance"
import { CorrectVisitDialog } from "@/components/attendance/correct-visit-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListPagination } from "@/components/shared/list-pagination"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatTime } from "@/lib/format"

export type VisitRow = {
  id: string
  memberId: string
  name: string
  memberCode: string
  photoUrl: string | null
  checkIn: string
  checkOut: string | null
  /** "HH:mm" in IST, for the correction form. */
  checkInTime: string
  checkOutTime: string
  editedBy: string | null
}

function duration(checkIn: string, checkOut: string | null, now: string): string {
  const end = new Date(checkOut ?? now)
  const minutes = Math.max(0, Math.round((end.getTime() - new Date(checkIn).getTime()) / 60_000))
  const h = Math.floor(minutes / 60)
  return h > 0 ? `${h}h ${minutes % 60}m` : `${minutes}m`
}

function CheckOutButton({ visit }: { visit: VisitRow }) {
  const [pending, setPending] = useState(false)
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        const result = await memberCheckOut({ id: visit.id })
        setPending(false)
        if (result.success) toast.success(`${visit.name} checked out`)
        else toast.error(result.error)
      }}
    >
      {pending ? <Spinner /> : <LogOutIcon />}
      Check out
    </Button>
  )
}

export function MemberVisits({
  visits,
  now,
  dayLabel,
  canCheckOut,
  canEdit,
  canDelete,
  total,
  page,
  pageSize,
}: {
  visits: VisitRow[]
  /** Server render time (ISO), used for the length of visits still open. */
  now: string
  dayLabel: string
  canCheckOut: boolean
  canEdit: boolean
  canDelete: boolean
  total?: number
  page?: number
  pageSize?: number
}) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y rounded-lg border">
        {visits.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
            <PersonAvatar name={v.name} photoUrl={v.photoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <Link href={`/members/${v.memberId}`} className="-my-2.5 inline-block py-2.5 max-w-full truncate align-bottom font-medium hover:underline">
                {v.name}
              </Link>
              <p className="text-sm text-muted-foreground" data-numeric>
                <span className="font-mono">{v.memberCode}</span> · {formatTime(v.checkIn)} –{" "}
                {v.checkOut ? formatTime(v.checkOut) : "now"} · {duration(v.checkIn, v.checkOut, now)}
              </p>
            </div>
            <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
              {v.editedBy && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="outline" className="mr-1">
                      Edited
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>Corrected by {v.editedBy}</TooltipContent>
                </Tooltip>
              )}
              {!v.checkOut && canCheckOut && <CheckOutButton visit={v} />}
              {canEdit && (
                <CorrectVisitDialog
                  visit={{ id: v.id, name: v.name, dayLabel, checkIn: v.checkInTime, checkOut: v.checkOutTime }}
                  trigger={
                    <Button variant="ghost" size="icon" aria-label={`Correct visit for ${v.name}`}>
                      <PencilIcon />
                    </Button>
                  }
                />
              )}
              {canDelete && (
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete visit for ${v.name}`}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2Icon />
                    </Button>
                  }
                  title="Delete this check-in?"
                  description={`Removes ${v.name}'s visit at ${formatTime(v.checkIn)}. Use this for mistaken check-ins.`}
                  successMessage="Check-in deleted"
                  onConfirm={() => deleteMemberAttendance({ id: v.id })}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      {total !== undefined && page !== undefined && pageSize !== undefined && (
        <ListPagination total={total} page={page} pageSize={pageSize} />
      )}
    </div>
  )
}
