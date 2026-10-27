import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react"
import { cn } from "cn"

import { formatINR } from "@/lib/format"

const WARNING_PERCENT = 80

/**
 * Spent vs budget bar. At 80% it shows a warning; over 100% it turns
 * destructive. State is always spelled out in text with an icon, never colour alone.
 */
export function BudgetProgress({ spent, budget }: { spent: number; budget: number }) {
  const percent = Math.round((spent / budget) * 100)
  const over = percent > 100
  const warn = !over && percent >= WARNING_PERCENT

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-label={`${percent}% of budget used`}
      >
        <div
          className={cn("h-full rounded-full transition-all", over ? "bg-destructive" : warn ? "bg-warning" : "bg-primary")}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <span className="tabular-nums text-muted-foreground">
          {formatINR(spent)} of {formatINR(budget)}
        </span>
        {over ? (
          <span className="flex items-center gap-1 font-medium text-destructive">
            <CircleAlertIcon className="size-4" /> Over by {formatINR(spent - budget)}
          </span>
        ) : warn ? (
          <span className="flex items-center gap-1 font-medium">
            <TriangleAlertIcon className="size-4 fill-warning text-foreground" /> {percent}% used, {percent >= 100 ? "at the limit" : "near the limit"}
          </span>
        ) : (
          <span className="tabular-nums text-muted-foreground">{percent}% used</span>
        )}
      </div>
    </div>
  )
}
