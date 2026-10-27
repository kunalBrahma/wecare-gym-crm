import type { Metadata } from "next"
import { WalletIcon } from "lucide-react"

import { DateRangeFilter } from "@/components/finance/date-range-filter"
import { PaymentsTable } from "@/components/finance/payments-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatTiles } from "@/components/shared/stat-tiles"
import { SearchInput, SelectFilter } from "@/components/shared/url-filters"
import type { Prisma } from "@/generated/prisma/client"
import { PaymentMethod } from "@/generated/prisma/enums"
import { todayInput } from "@/lib/attendance"
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/constants"
import { db } from "@/lib/db"
import { dateInputToIST, formatINR } from "@/lib/format"
import { pageParams, param } from "@/lib/pagination"

export const metadata: Metadata = { title: "Payments" }

const DATE = /^\d{4}-\d{2}-\d{2}$/

export default async function PaymentsPage(props: PageProps<"/finance/payments">) {
  const searchParams = await props.searchParams
  const { page, pageSize, skip, take } = pageParams(searchParams)
  const today = todayInput()
  const fromParam = param(searchParams, "from")
  const toParam = param(searchParams, "to")
  const from = fromParam && DATE.test(fromParam) ? fromParam : `${today.slice(0, 7)}-01`
  const to = toParam && DATE.test(toParam) ? toParam : today
  const method = param(searchParams, "method")
  const q = param(searchParams, "q")

  const where: Prisma.PaymentWhereInput = {
    paidAt: { gte: dateInputToIST(from), lt: new Date(dateInputToIST(to).getTime() + 86_400_000) },
    ...(method && (Object.values(PaymentMethod) as string[]).includes(method) && { method: method as PaymentMethod }),
    ...(q && {
      member: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { memberCode: { contains: q, mode: "insensitive" } },
          { phone: { contains: q.replace(/\D/g, "") || q } },
        ],
      },
    }),
  }

  const [payments, total, sums] = await Promise.all([
    db.payment.findMany({
      where,
      orderBy: { paidAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        amount: true,
        method: true,
        paidAt: true,
        note: true,
        member: { select: { id: true, name: true, memberCode: true } },
        membership: { select: { plan: { select: { name: true } } } },
      },
    }),
    db.payment.count({ where }),
    db.payment.groupBy({ by: ["method"], where, _sum: { amount: true } }),
  ])

  const byMethod = (m: PaymentMethod) => sums.find((s) => s.method === m)?._sum.amount ?? 0
  const grandTotal = sums.reduce((sum, s) => sum + (s._sum.amount ?? 0), 0)

  return (
    <>
      <PageHeader title="Payments" description="Membership income. Payments are recorded when a plan is assigned or renewed." />

      <StatTiles
        items={[
          { label: "Total received", value: formatINR(grandTotal) },
          { label: "UPI", value: formatINR(byMethod("UPI")) },
          { label: "Cash", value: formatINR(byMethod("CASH")) },
          { label: "Card and bank", value: formatINR(byMethod("CARD") + byMethod("BANK_TRANSFER")) },
        ]}
      />

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <SearchInput placeholder="Search member" />
        <DateRangeFilter from={from} to={to} today={today} />
        <SelectFilter
          label="Method"
          paramKey="method"
          allLabel="Any method"
          options={PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
        />
      </div>

      {payments.length === 0 ? (
        <EmptyState icon={WalletIcon} title="No payments in this range" description="Try a wider date range." />
      ) : (
        <PaymentsTable
          payments={payments.map((p) => ({
            id: p.id,
            amount: p.amount,
            method: p.method,
            paidAt: p.paidAt.toISOString(),
            note: p.note,
            memberId: p.member.id,
            memberName: p.member.name,
            memberCode: p.member.memberCode,
            planName: p.membership?.plan.name ?? null,
          }))}
          total={total}
          page={page}
          pageSize={pageSize}
        />
      )}
    </>
  )
}
