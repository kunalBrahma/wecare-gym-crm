"use client"

import type { Route } from "next"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ListPagination({
  page,
  pageSize,
  total,
}: {
  page: number
  pageSize: number
  total: number
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const pages = Math.max(1, Math.ceil(total / pageSize))

  if (total === 0) return null

  function hrefFor(target: number): Route {
    const params = new URLSearchParams(searchParams)
    if (target <= 1) params.delete("page")
    else params.set("page", String(target))
    const query = params.toString()
    return (query ? `${pathname}?${query}` : pathname) as Route
  }

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Button variant="outline" size="icon" asChild>
            <Link href={hrefFor(page - 1)} aria-label="Previous page">
              <ChevronLeftIcon />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon" disabled aria-label="Previous page">
            <ChevronLeftIcon />
          </Button>
        )}
        <span className="min-w-16 text-center text-sm tabular-nums">
          {page} / {pages}
        </span>
        {page < pages ? (
          <Button variant="outline" size="icon" asChild>
            <Link href={hrefFor(page + 1)} aria-label="Next page">
              <ChevronRightIcon />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="icon" disabled aria-label="Next page">
            <ChevronRightIcon />
          </Button>
        )}
      </div>
    </nav>
  )
}
