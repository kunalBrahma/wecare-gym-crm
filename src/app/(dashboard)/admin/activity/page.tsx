import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, HistoryIcon } from "lucide-react"

import { ActivityList } from "@/components/admin/activity-list"
import { EmptyState } from "@/components/shared/empty-state"
import { ListPagination } from "@/components/shared/list-pagination"
import { PageHeader } from "@/components/shared/page-header"
import { SelectFilter } from "@/components/shared/url-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { ENTITY_LABELS } from "@/lib/activity"
import { activityTargetNames } from "@/lib/activity-targets"
import { db } from "@/lib/db"
import { pageParams, param } from "@/lib/pagination"

export const metadata: Metadata = { title: "Activity log" }

export default async function ActivityPage(props: PageProps<"/admin/activity">) {
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const userId = param(searchParams, "user")
  const entity = param(searchParams, "entity")

  const where: Prisma.ActivityLogWhereInput = {
    ...(userId && { userId }),
    ...(entity && { entity }),
  }

  const [items, total, users] = await Promise.all([
    db.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: { id: true, action: true, entity: true, entityId: true, createdAt: true, user: { select: { name: true } } },
    }),
    db.activityLog.count({ where }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ])

  const targetNames = await activityTargetNames(items)

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2">
          <Link href="/admin">
            <ArrowLeftIcon />
            All staff
          </Link>
        </Button>
        <PageHeader title="Activity log" description="Every change made by staff, newest first." />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SelectFilter
          label="Staff member"
          paramKey="user"
          allLabel="All staff"
          options={users.map((u) => ({ value: u.id, label: u.name }))}
        />
        <SelectFilter
          label="Record type"
          paramKey="entity"
          allLabel="All records"
          options={Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label }))}
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No activity"
          description={userId || entity ? "Nothing matches these filters." : "Changes will show up here."}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <ActivityList items={items} targetNames={targetNames} />
          <ListPagination page={page} pageSize={pageSize} total={total} />
        </div>
      )}
    </>
  )
}
