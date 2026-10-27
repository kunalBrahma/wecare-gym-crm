import type { Metadata } from "next"
import Link from "next/link"
import { CalendarClockIcon, IdCardIcon, PlusIcon } from "lucide-react"

import { PlanFormDialog } from "@/components/memberships/plan-form-dialog"
import { PlansTable } from "@/components/memberships/plans-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EXPIRING_WINDOW_DAYS } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { addDays } from "@/lib/format"
import { currentMembershipWhere } from "@/lib/members"
import { pageParams } from "@/lib/pagination"
import { can } from "@/lib/permissions"

export const metadata: Metadata = { title: "Memberships" }

export default async function MembershipsPage(props: PageProps<"/memberships">) {
  const user = await requireAccess("memberships:read")
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const now = new Date()
  const soon = addDays(now, EXPIRING_WINDOW_DAYS)

  const [plans, total, expiringCount] = await Promise.all([
    db.membershipPlan.findMany({
      orderBy: [{ isActive: "desc" }, { durationDays: "asc" }],
      skip,
      take,
      select: {
        id: true,
        name: true,
        durationDays: true,
        price: true,
        description: true,
        isActive: true,
        _count: { select: { memberships: { where: { ...currentMembershipWhere(now), member: { deletedAt: null } } } } },
      },
    }),
    db.membershipPlan.count(),
    db.member.count({
      where: {
        deletedAt: null,
        memberships: { some: { endDate: { gt: now, lte: soon } }, none: { endDate: { gt: soon } } },
      },
    }),
  ])

  const canCreate = can(user, "memberships:create")

  return (
    <>
      <PageHeader title="Memberships" description="Plans you sell and memberships about to run out.">
        {canCreate && (
          <PlanFormDialog
            trigger={
              <Button>
                <PlusIcon />
                New plan
              </Button>
            }
          />
        )}
      </PageHeader>

      {can(user, "members:read") && (
        <Card className="py-0">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
                <CalendarClockIcon className="size-5" />
              </span>
              <div>
                <p className="font-medium">
                  {expiringCount} {expiringCount === 1 ? "membership expires" : "memberships expire"} in the next{" "}
                  {EXPIRING_WINDOW_DAYS} days
                </p>
                <p className="text-sm text-muted-foreground">Members with no renewal lined up yet.</p>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link href="/members?status=expiring">View list</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {plans.length === 0 ? (
        <EmptyState icon={IdCardIcon} title="No plans yet" description="Create a plan before assigning memberships." />
      ) : (
        <PlansTable
          plans={plans.map(({ _count, ...plan }) => ({ ...plan, activeMembers: _count.memberships }))}
          total={total}
          page={page}
          pageSize={pageSize}
          canUpdate={can(user, "memberships:update")}
          canDelete={can(user, "memberships:delete")}
        />
      )}
    </>
  )
}
