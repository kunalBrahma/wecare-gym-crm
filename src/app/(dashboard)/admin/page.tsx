import type { Metadata } from "next"
import Link from "next/link"
import { HistoryIcon, PlusIcon, UsersIcon } from "lucide-react"

import { UsersTable } from "@/components/admin/users-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchInput, SelectFilter } from "@/components/shared/url-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { pageParams, param } from "@/lib/pagination"

export const metadata: Metadata = { title: "Admin" }

export default async function AdminPage(props: PageProps<"/admin">) {
  const currentUser = await requireAccess("ADMIN_ONLY")
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const q = param(searchParams, "q")
  const status = param(searchParams, "status")

  const where: Prisma.UserWhereInput = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(status === "active" && { isActive: true }),
    ...(status === "inactive" && { isActive: false }),
  }

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      skip,
      take,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        permissions: true,
        lastLoginAt: true,
      },
    }),
    db.user.count({ where }),
  ])

  const filtered = Boolean(q || status)

  return (
    <>
      <PageHeader title="Admin" description="Staff accounts and what each one can do.">
        <Button variant="outline" asChild>
          <Link href="/admin/activity">
            <HistoryIcon />
            Activity log
          </Link>
        </Button>
        <Button asChild>
          <Link href="/admin/new">
            <PlusIcon />
            Add sub admin
          </Link>
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput placeholder="Search name or email" />
        <SelectFilter
          label="Status"
          paramKey="status"
          allLabel="All statuses"
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
          ]}
        />
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={filtered ? "No matching accounts" : "No sub admins yet"}
          description={
            filtered ? "Try a different search or filter." : "Add a sub admin to give staff limited access."
          }
        />
      ) : (
        <UsersTable
          users={users.map((u) => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null }))}
          currentUserId={currentUser.id}
          total={total}
          page={page}
          pageSize={pageSize}
        />
      )}
    </>
  )
}
