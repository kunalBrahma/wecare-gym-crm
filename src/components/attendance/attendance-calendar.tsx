import type { Route } from "next"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { AttendanceStatus } from "@/generated/prisma/enums"
import { ATTENDANCE_STATUS_LABELS, MONTH_NAMES } from "@/lib/constants"

export type CalendarMark = { kind: "visit"; count: number } | { kind: "status"; status: AttendanceStatus }

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  PRESENT: "bg-success text-success-foreground",
  ABSENT: "bg-destructive text-white",
}

function monthParam(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month - 1, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

/**
 * Month grid for one person. `marks` is keyed by day of month. Navigation
 * links keep the profile on its attendance tab.
 */
export function AttendanceCalendar({
  year,
  month,
  marks,
  basePath,
  todayKey,
  legend,
}: {
  year: number
  month: number
  marks: Record<number, CalendarMark>
  basePath: string
  /** "yyyy-MM-dd" of today, to outline it and stop navigation into the future. */
  todayKey: string
  legend: "visits" | "status"
}) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const leadingBlanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  const thisMonth = todayKey.slice(0, 7)
  const current = monthParam(year, month)
  const href = (m: string) => `${basePath}?tab=attendance&month=${m}` as Route

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {MONTH_NAMES[month - 1]} {year}
        </CardTitle>
        <CardAction className="flex gap-1">
          <Button variant="outline" size="icon" asChild>
            <Link href={href(monthParam(year, month - 1))} aria-label="Previous month" scroll={false}>
              <ChevronLeftIcon />
            </Link>
          </Button>
          {current < thisMonth ? (
            <Button variant="outline" size="icon" asChild>
              <Link href={href(monthParam(year, month + 1))} aria-label="Next month" scroll={false}>
                <ChevronRightIcon />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="icon" disabled aria-label="Next month">
              <ChevronRightIcon />
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={`${MONTH_NAMES[month - 1]} ${year}`}>
          {WEEKDAYS.map((d) => (
            <div key={d} className="pb-1 text-xs font-medium text-muted-foreground" role="columnheader">
              {d}
            </div>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <div key={`blank-${i}`} aria-hidden />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1
            const key = `${current}-${String(day).padStart(2, "0")}`
            const mark = marks[day]
            const future = key > todayKey
            const label =
              mark?.kind === "visit"
                ? `${mark.count} visit${mark.count === 1 ? "" : "s"}`
                : mark?.kind === "status"
                  ? ATTENDANCE_STATUS_LABELS[mark.status]
                  : future
                    ? ""
                    : "Not marked"
            return (
              <div
                key={day}
                role="gridcell"
                aria-label={`${day} ${MONTH_NAMES[month - 1]}: ${label}`}
                title={label}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-md text-sm tabular-nums",
                  mark?.kind === "visit" && cn("font-medium", STATUS_STYLE.PRESENT),
                  mark?.kind === "status" && cn("font-medium", STATUS_STYLE[mark.status]),
                  !mark && (future ? "text-muted-foreground/40" : "text-muted-foreground"),
                  key === todayKey && "ring-2 ring-ring ring-offset-2 ring-offset-card",
                )}
              >
                {day}
              </div>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {legend === "visits" ? (
            <span className="flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm", STATUS_STYLE.PRESENT)} /> Present
            </span>
          ) : (
            (Object.keys(STATUS_STYLE) as AttendanceStatus[]).map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={cn("size-3 rounded-sm", STATUS_STYLE[s])} /> {ATTENDANCE_STATUS_LABELS[s]}
              </span>
            ))
          )}
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm border border-dashed" /> Not marked
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
