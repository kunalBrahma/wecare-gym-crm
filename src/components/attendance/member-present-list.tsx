"use client"

import Link from "next/link"
import { CheckIcon, UndoIcon } from "lucide-react"

import { unmarkMember } from "@/actions/attendance"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListPagination } from "@/components/shared/list-pagination"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatTime } from "@/lib/format"

export type PresentRow = {
  id: string
  memberId: string
  name: string
  memberCode: string
  photoUrl: string | null
  /** ISO time the mark was saved. */
  markedAt: string
  editedBy: string | null
}

export function MemberPresentList({
  rows,
  date,
  dayLabel,
  canUnmark,
  total,
  page,
  pageSize,
}: {
  rows: PresentRow[]
  date: string
  dayLabel: string
  canUnmark: boolean
  total: number
  page: number
  pageSize: number
}) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y overflow-hidden rounded-lg border">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 border-l-4 border-l-success bg-success/5 p-3">
            <PersonAvatar name={r.name} photoUrl={r.photoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <Link
                href={`/members/${r.memberId}`}
                className="-my-2.5 inline-block max-w-full truncate py-2.5 align-bottom font-medium hover:underline"
              >
                {r.name}
              </Link>
              <p className="flex items-center gap-1.5 text-sm font-medium text-success" data-numeric>
                <CheckIcon className="size-4 shrink-0" />
                Present
                <span className="truncate font-normal text-muted-foreground">
                  · <span className="font-mono">{r.memberCode}</span> · marked at {formatTime(r.markedAt)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1">
              {r.editedBy && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="outline" className="mr-1">
                      Edited
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>Marked later by {r.editedBy}</TooltipContent>
                </Tooltip>
              )}
              {canUnmark && (
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="icon" aria-label={`Remove present mark for ${r.name}`}>
                      <UndoIcon />
                    </Button>
                  }
                  title="Remove present mark?"
                  description={`${r.name} will count as absent on ${dayLabel}.`}
                  confirmLabel="Remove"
                  successMessage="Present mark removed"
                  onConfirm={() => unmarkMember({ memberId: r.memberId, date })}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      <ListPagination total={total} page={page} pageSize={pageSize} />
    </div>
  )
}
