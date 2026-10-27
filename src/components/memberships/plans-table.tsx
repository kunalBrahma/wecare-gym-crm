"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { PencilIcon, Trash2Icon } from "lucide-react"

import { deletePlan } from "@/actions/plans"
import { PlanFormDialog } from "@/components/memberships/plan-form-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DataTable } from "@/components/shared/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatINR, toRupees } from "@/lib/format"

export type PlanRow = {
  id: string
  name: string
  durationDays: number
  price: number
  description: string | null
  isActive: boolean
  activeMembers: number
}

function durationLabel(days: number): string {
  if (days % 365 === 0) return `${days / 365} year${days === 365 ? "" : "s"}`
  if (days % 30 === 0) return `${days / 30} month${days === 30 ? "" : "s"}`
  return `${days} days`
}

function PlanActions({ plan, canUpdate, canDelete }: { plan: PlanRow; canUpdate: boolean; canDelete: boolean }) {
  return (
    <div className="flex justify-end gap-1">
      {canUpdate && (
        <PlanFormDialog
          plan={{
            id: plan.id,
            name: plan.name,
            durationDays: plan.durationDays,
            price: toRupees(plan.price),
            description: plan.description ?? "",
            isActive: plan.isActive,
          }}
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Edit ${plan.name}`}>
              <PencilIcon />
            </Button>
          }
        />
      )}
      {canDelete && (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Delete ${plan.name}`} className="text-destructive hover:text-destructive">
              <Trash2Icon />
            </Button>
          }
          title={`Delete ${plan.name}?`}
          description="Only plans that were never sold can be deleted. Otherwise mark the plan inactive."
          successMessage="Plan deleted"
          onConfirm={() => deletePlan({ id: plan.id })}
        />
      )}
    </div>
  )
}

export function PlansTable({
  plans,
  total,
  page,
  pageSize,
  canUpdate,
  canDelete,
}: {
  plans: PlanRow[]
  total: number
  page: number
  pageSize: number
  canUpdate: boolean
  canDelete: boolean
}) {
  const columns: ColumnDef<PlanRow>[] = [
    {
      header: "Plan",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="font-medium">{row.original.name}</p>
          {row.original.description && (
            <p className="truncate text-muted-foreground">{row.original.description}</p>
          )}
        </div>
      ),
    },
    { header: "Duration", cell: ({ row }) => durationLabel(row.original.durationDays) },
    { header: "Price", cell: ({ row }) => formatINR(row.original.price) },
    { header: "Active members", cell: ({ row }) => row.original.activeMembers },
    {
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "outline" : "secondary"}>
          {row.original.isActive ? "On sale" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <PlanActions plan={row.original} canUpdate={canUpdate} canDelete={canDelete} />,
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={plans}
      total={total}
      page={page}
      pageSize={pageSize}
      getRowId={(p) => p.id}
      renderCard={(plan) => (
        <div className="flex items-start gap-3 rounded-lg border p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{plan.name}</p>
              <Badge variant={plan.isActive ? "outline" : "secondary"}>{plan.isActive ? "On sale" : "Inactive"}</Badge>
            </div>
            <p className="text-lg font-semibold" data-numeric>
              {formatINR(plan.price)}
              <span className="text-sm font-normal text-muted-foreground"> / {durationLabel(plan.durationDays)}</span>
            </p>
            <p className="text-sm text-muted-foreground">{plan.activeMembers} active members</p>
          </div>
          <PlanActions plan={plan} canUpdate={canUpdate} canDelete={canDelete} />
        </div>
      )}
    />
  )
}
