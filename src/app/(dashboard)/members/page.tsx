import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon, UsersIcon } from "lucide-react"

import { MembersTable } from "@/components/members/members-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchInput, SelectFilter } from "@/components/shared/url-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { MemberStatus } from "@/generated/prisma/enums"
import { EXPIRING_WINDOW_DAYS, MEMBER_STATUS_LABELS } from "@/lib/constants"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { addDays } from "@/lib/format"
import { syncMemberStatuses } from "@/lib/members"
import { pageParams, param } from "@/lib/pagination"
import { can } from "@/lib/permissions"
import { memberPhotoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Members" }

const STATUS_VALUES = Object.values(MemberStatus)

function statusWhere(status: string | undefined, now: Date): Prisma.MemberWhereInput {
  if (status === "expiring") {
    const soon = addDays(now, EXPIRING_WINDOW_DAYS)
    return { memberships: { some: { endDate: { gt: now, lte: soon } }, none: { endDate: { gt: soon } } } }
  }
  if (status && (STATUS_VALUES as string[]).includes(status)) return { status: status as MemberStatus }
  return {}
}

export default async function MembersPage(props: PageProps<"/members">) {
  const user = await requireAccess("members:read")
  await syncMemberStatuses()

  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const q = param(searchParams, "q")
  const status = param(searchParams, "status")
  const now = new Date()

  const where: Prisma.MemberWhereInput = {
    deletedAt: null,
    ...statusWhere(status, now),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q.replace(/\D/g, "") || q } },
        { memberCode: { contains: q, mode: "insensitive" } },
      ],
    }),
  }

  const [members, total] = await Promise.all([
    db.member.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        memberCode: true,
        name: true,
        phone: true,
        photo: true,
        status: true,
        joinedAt: true,
        memberships: {
          orderBy: { endDate: "desc" },
          take: 1,
          select: { endDate: true, plan: { select: { name: true } } },
        },
      },
    }),
    db.member.count({ where }),
  ])

  const filtered = Boolean(q || status)

  return (
    <>
      <PageHeader title="Members" description="Everyone who trains at the gym.">
        {can(user, "members:create") && (
          <Button asChild>
            <Link href="/members/new">
              <PlusIcon />
              Add member
            </Link>
          </Button>
        )}
      </PageHeader>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput placeholder="Search name, phone or code" />
        <SelectFilter
          label="Status"
          paramKey="status"
          allLabel="All members"
          options={[
            ...STATUS_VALUES.map((value) => ({ value, label: MEMBER_STATUS_LABELS[value] })),
            { value: "expiring", label: `Expiring in ${EXPIRING_WINDOW_DAYS} days` },
          ]}
        />
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={filtered ? "No matching members" : "No members yet"}
          description={filtered ? "Try a different search or filter." : "Add your first member to get started."}
        >
          {!filtered && can(user, "members:create") && (
            <Button asChild>
              <Link href="/members/new">
                <PlusIcon />
                Add member
              </Link>
            </Button>
          )}
        </EmptyState>
      ) : (
        <MembersTable
          members={members.map((m) => ({
            id: m.id,
            memberCode: m.memberCode,
            name: m.name,
            phone: m.phone,
            photoUrl: memberPhotoUrl(m.photo),
            status: m.status,
            joinedAt: m.joinedAt.toISOString(),
            latest: m.memberships[0]
              ? { planName: m.memberships[0].plan.name, endDate: m.memberships[0].endDate.toISOString() }
              : null,
          }))}
          total={total}
          page={page}
          pageSize={pageSize}
        />
      )}
    </>
  )
}
