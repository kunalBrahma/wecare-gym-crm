import type * as React from "react"
import { CalendarClockIcon, CalendarPlusIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { EXPIRING_WINDOW_DAYS } from "@/lib/constants"
import { formatDate, lastValidDay } from "@/lib/format"

const DAY = 86_400_000

type Period = { planName: string; startDate: Date; endDate: Date }

export function MembershipStatusCard({
  current,
  upcoming,
  lastEnded,
  now,
  action,
}: {
  current: Period | undefined
  upcoming: Period | undefined
  lastEnded: Period | undefined
  now: Date
  action?: React.ReactNode
}) {
  if (!current) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Membership</CardTitle>
          <CardDescription>
            {upcoming
              ? `${upcoming.planName} starts on ${formatDate(upcoming.startDate)}.`
              : lastEnded
                ? `${lastEnded.planName} ended on ${formatDate(lastValidDay(lastEnded.endDate))}. Renew to let them check in.`
                : "No membership yet. Assign a plan to let them check in."}
          </CardDescription>
          <CardAction>
            <Badge variant={upcoming ? "secondary" : lastEnded ? "destructive" : "outline"}>
              {upcoming ? "Upcoming" : lastEnded ? "Expired" : "No plan"}
            </Badge>
          </CardAction>
        </CardHeader>
        {action && <CardContent>{action}</CardContent>}
      </Card>
    )
  }

  const total = Math.round((current.endDate.getTime() - current.startDate.getTime()) / DAY)
  const daysLeft = Math.max(0, Math.ceil((current.endDate.getTime() - now.getTime()) / DAY))
  const used = Math.min(100, Math.max(0, ((total - daysLeft) / total) * 100))
  const expiringSoon = daysLeft <= EXPIRING_WINDOW_DAYS && !upcoming

  return (
    <Card>
      <CardHeader>
        <CardDescription>Current membership</CardDescription>
        <CardTitle className="text-xl">{current.planName}</CardTitle>
        <CardAction>
          <Badge variant={expiringSoon ? "destructive" : "default"}>{expiringSoon ? "Expiring soon" : "Active"}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-4xl font-semibold tracking-tight" data-numeric>
              {daysLeft}
            </p>
            <p className="text-sm text-muted-foreground">{daysLeft === 1 ? "day left" : "days left"}</p>
          </div>
          <p className="text-right text-sm text-muted-foreground">
            Valid till
            <span className="block text-base font-medium text-foreground">
              {formatDate(lastValidDay(current.endDate))}
            </span>
          </p>
        </div>

        <div className="space-y-2">
          <Progress value={used} aria-label={`${Math.round(used)}% of membership used`} />
          <div className="flex justify-between text-xs text-muted-foreground" data-numeric>
            <span>{formatDate(current.startDate)}</span>
            <span>{total} days</span>
          </div>
        </div>

        {upcoming ? (
          <p className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
            <CalendarPlusIcon className="size-4 shrink-0 text-muted-foreground" />
            Renewed: {upcoming.planName} from {formatDate(upcoming.startDate)}
          </p>
        ) : expiringSoon ? (
          <p className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <CalendarClockIcon className="size-4 shrink-0" />
            Ends in {daysLeft} {daysLeft === 1 ? "day" : "days"} with no renewal lined up.
          </p>
        ) : null}

        {action}
      </CardContent>
    </Card>
  )
}
