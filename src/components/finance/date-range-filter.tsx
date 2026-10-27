"use client"

import { useTransition } from "react"
import type { Route } from "next"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { DatePicker } from "@/components/shared/date-picker"

/** From / to dates kept in `?from=` and `?to=` (yyyy-MM-dd). */
export function DateRangeFilter({ from, to, today }: { from: string; to: string; today: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  function set(key: "from" | "to", value: string) {
    const params = new URLSearchParams(searchParams)
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete("page")
    const query = params.toString()
    startTransition(() => router.replace((query ? `${pathname}?${query}` : pathname) as Route, { scroll: false }))
  }

  const year = Number(today.slice(0, 4))
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
      <div className="sm:w-40">
        <DatePicker value={from} onChange={(v) => set("from", v)} placeholder="From" maxDate={to || today} toYear={year} />
      </div>
      <div className="sm:w-40">
        <DatePicker value={to} onChange={(v) => set("to", v)} placeholder="To" maxDate={today} toYear={year} />
      </div>
    </div>
  )
}
