"use client"

import { usePathname } from "next/navigation"

import { ModeToggle } from "@/components/layout/mode-toggle"
import { titleForPath } from "@/components/layout/nav-items"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-10 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:rounded-t-xl">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1 size-10 md:size-7" />
        <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
        <h1 className="truncate text-base font-medium">{titleForPath(pathname)}</h1>
        <div className="ml-auto">
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
