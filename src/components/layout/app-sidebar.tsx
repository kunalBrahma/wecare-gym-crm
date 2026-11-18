"use client"

import type * as React from "react"
import Image from "next/image"
import Link from "next/link"

import { NAV_ITEMS } from "@/components/layout/nav-items"
import { NavMain } from "@/components/layout/nav-main"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { meetsRequirement, type PermissionSubject } from "@/lib/permissions"

type SidebarUser = PermissionSubject & { name: string; email: string }

export function AppSidebar({
  user,
  gymName,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: SidebarUser; gymName: string }) {
  const items = NAV_ITEMS.filter((item) => !item.requires || meetsRequirement(user, item.requires))

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="h-auto data-[slot=sidebar-menu-button]:p-1.5!">
              <Link href="/">
                <Image
                  src="/brand/logo.webp"
                  alt={gymName}
                  width={1042}
                  height={644}
                  priority
                  className="h-16 w-auto rounded-md"
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
