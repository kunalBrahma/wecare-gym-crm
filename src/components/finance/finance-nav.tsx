"use client"

import type { Route } from "next"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

const LINKS: { href: Route; label: string }[] = [
  { href: "/finance", label: "Overview" },
  { href: "/finance/expenses", label: "Expenses" },
  { href: "/finance/budgets", label: "Budgets" },
  { href: "/finance/payments", label: "Payments" },
  { href: "/finance/salaries", label: "Salaries" },
  { href: "/finance/categories", label: "Categories" },
]

export function FinanceNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Finance sections" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex w-max gap-1 border-b">
        {LINKS.map((link) => {
          const active = link.href === "/finance" ? pathname === "/finance" : pathname.startsWith(link.href)
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-10 items-center border-b-2 px-3 text-sm font-medium transition-colors",
                  active
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
