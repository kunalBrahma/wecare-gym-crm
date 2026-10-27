import type { Metadata } from "next"
import { CalendarXIcon, UserCogIcon } from "lucide-react"

import { AttendanceTabs, DateNav } from "@/components/attendance/attendance-toolbar"
import { EmployeeRoster } from "@/components/attendance/employee-roster"
import { MemberCheckIn } from "@/components/attendance/member-check-in"
import { MemberVisits, type VisitRow } from "@/components/attendance/member-visits"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { closeStaleMemberCheckIns, dayValue, todayInput } from "@/lib/attendance"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { formatDay, toTimeInput } from "@/lib/format"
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
  const renderedAt = new Date().toISOString()

  await db.$transaction((tx) => closeStaleMemberCheckIns(tx))

  const visitSelect = {
    id: true,
    checkIn: true,
    checkOut: true,
    member: { select: { id: true, name: true, memberCode: true, photo: true } },
    editedBy: { select: { name: true } },
  } as const

  const [visits, visitCount, inGym, roster, rosterCount, staffCounts] = await Promise.all([
    db.memberAttendance.findMany({
      where: { date: day },
      orderBy: { checkIn: "desc" },
      skip: tab === "members" ? skip : 0,
      take,
      select: visitSelect,
    }),
    db.memberAttendance.count({ where: { date: day } }),
    isToday
      ? db.memberAttendance.findMany({
          where: { date: day, checkOut: null },
          orderBy: { checkIn: "asc" },
          select: visitSelect,
        })
      : Promise.resolve([]),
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
            checkIn: true,
            checkOut: true,
            note: true,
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
  const toVisit = (v: (typeof visits)[number]): VisitRow => ({
    id: v.id,
    memberId: v.member.id,
    name: v.member.name,
    memberCode: v.member.memberCode,
    photoUrl: photoUrl("members", v.member.photo),
    checkIn: v.checkIn.toISOString(),
    checkOut: v.checkOut?.toISOString() ?? null,
    checkInTime: toTimeInput(v.checkIn),
    checkOutTime: v.checkOut ? toTimeInput(v.checkOut) : "",
    editedBy: v.editedBy?.name ?? null,
  })

  const canCreate = can(user, "attendance:create")
  const canUpdate = can(user, "attendance:update")
  const canDelete = can(user, "attendance:delete")

  const membersTab = (
    <>
      {isToday && (canCreate || inGym.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          {canCreate && <MemberCheckIn />}
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">In the gym now ({inGym.length})</h3>
            {inGym.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nobody is checked in right now.
              </p>
            ) : (
              <MemberVisits
                visits={inGym.map(toVisit)}
                now={renderedAt}
                dayLabel={dayLabel}
                canCheckOut={canCreate}
                canEdit={false}
                canDelete={false}
              />
            )}
          </section>
        </div>
      )}
      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">{isToday ? "Today's visits" : `Visits on ${dayLabel}`}</h3>
        {visits.length === 0 ? (
          <EmptyState
            icon={CalendarXIcon}
            title="No visits"
            description={isToday ? "Check-ins will appear here." : "Nobody checked in on this day."}
          />
        ) : (
          <MemberVisits
            visits={visits.map(toVisit)}
            now={renderedAt}
            dayLabel={dayLabel}
            canCheckOut={isToday && canCreate}
            canEdit={canUpdate}
            canDelete={canDelete}
            total={visitCount}
            page={tab === "members" ? page : 1}
            pageSize={pageSize}
          />
        )}
      </section>
    </>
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
            checkIn: a?.checkIn?.toISOString() ?? null,
            checkOut: a?.checkOut?.toISOString() ?? null,
            checkInTime: a?.checkIn ? toTimeInput(a.checkIn) : "",
            checkOutTime: a?.checkOut ? toTimeInput(a.checkOut) : "",
            note: a?.note ?? null,
            editedBy: a?.editedBy?.name ?? null,
          }
        })}
        date={date}
        dayLabel={dayLabel}
        isToday={isToday}
        canMark={isToday ? canCreate : canUpdate}
        canEdit={canUpdate}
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
          { label: "Member visits", value: String(visitCount) },
          { label: "In the gym now", value: isToday ? String(inGym.length) : "—" },
          { label: "Staff present", value: `${staff("PRESENT")} / ${rosterCount}` },
          { label: "Staff absent", value: String(staff("ABSENT")) },
        ]}
      />

      <AttendanceTabs
        tab={tab}
        members={membersTab}
        employees={employeesTab}
        memberCount={visitCount}
        employeeCount={rosterCount}
      />
    </>
  )
}
