import type * as React from "react"
import { cookies } from "next/headers"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { GYM_NAME } from "@/lib/brand"
import { requireUser } from "@/lib/dal"
import { db } from "@/lib/db"

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const [user, settings, cookieStore] = await Promise.all([
    requireUser(),
    db.gymSettings.findUnique({ where: { id: 1 }, select: { name: true } }),
    cookies(),
  ])
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 14)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" user={user} gymName={settings?.name ?? GYM_NAME} />
      <SidebarInset>
        <SiteHeader />
        <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
