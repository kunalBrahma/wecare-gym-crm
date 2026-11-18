import type { Metadata } from "next"
import { CalendarXIcon, UserCogIcon } from "lucide-react"

import { AttendanceTabs, DateNav } from "@/components/attendance/attendance-toolbar"
import { EmployeeRoster } from "@/components/attendance/employee-roster"
import { MemberMark } from "@/components/attendance/member-mark"
import { MemberPresentList } from "@/components/attendance/member-present-list"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { dayValue, todayInput } from "@/lib/attendance"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { formatDay } from "@/lib/format"
import { pageParams, param } from "@/lib/pagination"
import { can } from "@/lib/permissions"
import { photoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Attendance" }

const DATE = /^\d{4}-\d{2}-\d{2}$/

export default async function AttendancePage(props: PageProps<"/attendance">) {
  const user = await requireAccess("attendance:read")
  const searchParams = await props.searchParams
  const today = todayInput()
  const requested = param(searchParams, "date")
  const date = requested && DATE.test(requested) && requested <= today ? requested : today
  const tab = param(searchParams, "tab") === "employees" ? "employees" : "members"
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const day = dayValue(date)
  const isToday = date === today
  const dayLabel = formatDay(day, "EEE, dd MMM yyyy")

  const [present, presentCount, roster, rosterCount, staffCounts] = await Promise.all([
    db.memberAttendance.findMany({
      where: { date: day },
      orderBy: { markedAt: "desc" },
      skip: tab === "members" ? skip : 0,
      take,
      select: {
        id: true,
        markedAt: true,
        member: { select: { id: true, name: true, memberCode: true, photo: true } },
        editedBy: { select: { name: true } },
      },
    }),
    db.memberAttendance.count({ where: { date: day } }),
    db.employee.findMany({
      where: { deletedAt: null, status: { not: "TERMINATED" } },
      orderBy: { name: "asc" },
      skip: tab === "employees" ? skip : 0,
      take,
      select: {
        id: true,
        name: true,
        designation: true,
        photo: true,
        status: true,
        attendance: {
          where: { date: day },
          take: 1,
          select: {
            status: true,
            markedAt: true,
            editedBy: { select: { name: true } },
          },
        },
      },
    }),
    db.employee.count({ where: { deletedAt: null, status: { not: "TERMINATED" } } }),
    db.employeeAttendance.groupBy({
      by: ["status"],
      where: { date: day, employee: { deletedAt: null } },
      _count: true,
    }),
  ])

  const staff = (status: string) => staffCounts.find((c) => c.status === status)?._count ?? 0
  const canCreate = can(user, "attendance:create")
  const canUpdate = can(user, "attendance:update")
  const canDelete = can(user, "attendance:delete")

  const canMarkMembers = isToday ? canCreate : canCreate && canUpdate

  const membersTab = (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      {canMarkMembers && <MemberMark date={date} isToday={isToday} />}
      <section className={canMarkMembers ? "flex flex-col gap-3" : "flex flex-col gap-3 lg:col-span-2"}>
        <h3 className="text-lg font-semibold">
          {isToday ? "Present today" : `Present on ${dayLabel}`} ({presentCount})
        </h3>
        {present.length === 0 ? (
          <EmptyState
            icon={CalendarXIcon}
            title="Nobody marked present"
            description={isToday ? "Members you mark present will appear here." : "No members were marked present on this day."}
          />
        ) : (
          <MemberPresentList
            rows={present.map((p) => ({
              id: p.id,
              memberId: p.member.id,
              name: p.member.name,
              memberCode: p.member.memberCode,
              photoUrl: photoUrl("members", p.member.photo),
              markedAt: p.markedAt.toISOString(),
              editedBy: p.editedBy?.name ?? null,
            }))}
            date={date}
            dayLabel={dayLabel}
            canUnmark={canDelete}
            total={presentCount}
            page={tab === "members" ? page : 1}
            pageSize={pageSize}
          />
        )}
      </section>
    </div>
  )

  const employeesTab =
    roster.length === 0 ? (
      <EmptyState icon={UserCogIcon} title="No staff to show" description="Add employees to track their attendance." />
    ) : (
      <EmployeeRoster
        rows={roster.map((e) => {
          const a = e.attendance[0]
          return {
            employeeId: e.id,
            name: e.name,
            designation: e.designation,
            photoUrl: photoUrl("employees", e.photo),
            onLeaveStatus: e.status === "ON_LEAVE",
            status: a?.status ?? null,
            markedAt: a?.markedAt.toISOString() ?? null,
            editedBy: a?.editedBy?.name ?? null,
          }
        })}
        date={date}
        isToday={isToday}
        canMark={isToday ? canCreate : canCreate && canUpdate}
        total={rosterCount}
        page={tab === "employees" ? page : 1}
        pageSize={pageSize}
      />
    )

  return (
    <>
      <PageHeader title="Attendance" description={isToday ? `Today, ${formatDay(day, "dd MMM yyyy")}` : dayLabel}>
        <DateNav date={date} today={today} />
      </PageHeader>

      <StatTiles
        items={[
          { label: "Members present", value: String(presentCount) },
          { label: "Staff present", value: `${staff("PRESENT")} / ${rosterCount}` },
          { label: "Staff absent", value: String(staff("ABSENT")) },
          { label: "Staff not marked", value: String(Math.max(0, rosterCount - staff("PRESENT") - staff("ABSENT"))) },
        ]}
      />

      <AttendanceTabs
        tab={tab}
        members={membersTab}
        employees={employeesTab}
        memberCount={presentCount}
        employeeCount={rosterCount}
      />
    </>
  )
}
