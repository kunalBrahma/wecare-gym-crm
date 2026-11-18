import { CheckIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import type { AttendanceStatus } from "@/generated/prisma/enums"
import { ATTENDANCE_STATUS_LABELS } from "@/lib/constants"

const PILL: Record<AttendanceStatus, { icon: typeof CheckIcon; className: string }> = {
  PRESENT: { icon: CheckIcon, className: "bg-success text-success-foreground" },
  ABSENT: { icon: XIcon, className: "bg-destructive text-white" },
}

/** Solid green/red status with an icon, for attendance lists. */
export function AttendanceStatusPill({ status, className }: { status: AttendanceStatus; className?: string }) {
  const { icon: Icon, className: tone } = PILL[status]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" />
      {ATTENDANCE_STATUS_LABELS[status]}
    </span>
  )
}
