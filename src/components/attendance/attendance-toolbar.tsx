"use client"

import type * as React from "react"
import { useTransition } from "react"
import type { Route } from "next"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { addDays, format, parse } from "date-fns"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const FORMAT = "yyyy-MM-dd"

function useUpdateParams() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  function update(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key)
      else params.set(key, value)
    }
    params.delete("page")
    const query = params.toString()
    startTransition(() => router.push((query ? `${pathname}?${query}` : pathname) as Route, { scroll: false }))
  }

  return { update, pending }
}

/** Day navigator: previous / next day, a date picker and a jump to today. Future days are disabled. */
export function DateNav({ date, today }: { date: string; today: string }) {
  const { update, pending } = useUpdateParams()
  const current = parse(date, FORMAT, new Date())
  const go = (value: string) => update({ date: value === today ? null : value })

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => go(format(addDays(current, -1), FORMAT))}>
        <ChevronLeftIcon />
      </Button>
      <div className="w-44 flex-1 sm:flex-none">
        <DatePicker
          value={date}
          onChange={(value) => value && go(value > today ? today : value)}
          toYear={Number(today.slice(0, 4))}
          maxDate={today}
        />
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => go(format(addDays(current, 1), FORMAT))}
      >
        <ChevronRightIcon />
      </Button>
      {date !== today && (
        <Button variant="ghost" onClick={() => go(today)}>
          Today
        </Button>
      )}
      {pending && <Spinner className="text-muted-foreground" />}
    </div>
  )
}

/** Members / Employees tabs kept in the URL so the view survives refreshes and shared links. */
export function AttendanceTabs({
  tab,
  members,
  employees,
  memberCount,
  employeeCount,
}: {
  tab: "members" | "employees"
  members: React.ReactNode
  employees: React.ReactNode
  memberCount: number
  employeeCount: number
}) {
  const { update } = useUpdateParams()

  return (
    <Tabs value={tab} onValueChange={(value) => update({ tab: value === "members" ? null : value })} className="gap-4">
      <TabsList className="w-full sm:w-fit">
        <TabsTrigger value="members" className="flex-1 sm:flex-none">
          Members ({memberCount})
        </TabsTrigger>
        <TabsTrigger value="employees" className="flex-1 sm:flex-none">
          Employees ({employeeCount})
        </TabsTrigger>
      </TabsList>
      <TabsContent value="members" className="flex flex-col gap-6">
        {members}
      </TabsContent>
      <TabsContent value="employees" className="flex flex-col gap-6">
        {employees}
      </TabsContent>
    </Tabs>
  )
}
