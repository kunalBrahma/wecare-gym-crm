"use client"

import { useTransition } from "react"
import type { Route } from "next"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

function shift(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

/** Previous / next month in `?month=yyyy-MM`. Months after the current one are disabled. */
export function MonthNav({ monthKey, label, currentKey }: { monthKey: string; label: string; currentKey: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  function go(key: string) {
    const params = new URLSearchParams(searchParams)
    if (key === currentKey) params.delete("month")
    else params.set("month", key)
    params.delete("page")
    const query = params.toString()
    startTransition(() => router.push((query ? `${pathname}?${query}` : pathname) as Route, { scroll: false }))
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => go(shift(monthKey, -1))}>
        <ChevronLeftIcon />
      </Button>
      <span className="min-w-28 text-center font-medium tabular-nums" aria-live="polite">
        {label}
      </span>
      <Button
        variant="outline"
        size="icon"
        aria-label="Next month"
        disabled={monthKey >= currentKey}
        onClick={() => go(shift(monthKey, 1))}
      >
        <ChevronRightIcon />
      </Button>
      {monthKey !== currentKey && (
        <Button variant="ghost" onClick={() => go(currentKey)}>
          This month
        </Button>
      )}
      {pending && <Spinner className="text-muted-foreground" />}
    </div>
  )
}
