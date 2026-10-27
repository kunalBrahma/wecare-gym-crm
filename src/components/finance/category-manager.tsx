"use client"

import type * as React from "react"
import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { createCategory, deleteCategory, updateCategory } from "@/actions/finance"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ResponsiveDialog } from "@/components/shared/responsive-dialog"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { formatINR } from "@/lib/format"
import { type CategoryInput, categorySchema } from "@/schemas/finance"

export function CategoryDialog({
  category,
  trigger,
}: {
  category?: { id: string; name: string }
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const defaults = { name: category?.name ?? "" }
  const form = useForm<CategoryInput>({ resolver: zodResolver(categorySchema), defaultValues: defaults })

  function onSubmit(values: CategoryInput) {
    startTransition(async () => {
      const result = category ? await updateCategory({ ...values, id: category.id }) : await createCategory(values)
      if (!result.success) return void toast.error(result.error)
      toast.success(category ? "Category renamed" : "Category added")
      setOpen(false)
    })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (next) form.reset(defaults)
      }}
      trigger={trigger}
      title={category ? "Rename category" : "New category"}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="category-name">Name</FieldLabel>
                <Input {...field} id="category-name" placeholder="e.g. Supplements" aria-invalid={fieldState.invalid} autoFocus />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-end">
            {category ? "Save" : "Add category"}
          </SubmitButton>
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  )
}

export type CategoryRow = { id: string; name: string; expenseCount: number; monthSpend: number }

export function CategoryList({
  categories,
  monthLabel,
  canEdit,
  canDelete,
}: {
  categories: CategoryRow[]
  monthLabel: string
  canEdit: boolean
  canDelete: boolean
}) {
  return (
    <ul className="divide-y rounded-lg border">
      {categories.map((c) => (
        <li key={c.id} className="flex items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{c.name}</p>
            <p className="text-sm text-muted-foreground">
              {c.expenseCount} {c.expenseCount === 1 ? "expense" : "expenses"} · {formatINR(c.monthSpend)} in {monthLabel}
            </p>
          </div>
          {canEdit && (
            <CategoryDialog
              category={c}
              trigger={
                <Button variant="ghost" size="icon" aria-label={`Rename ${c.name}`}>
                  <PencilIcon />
                </Button>
              }
            />
          )}
          {canDelete && (
            <ConfirmDialog
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${c.name}`}
                  disabled={c.expenseCount > 0}
                  title={c.expenseCount > 0 ? "Categories with expenses cannot be deleted" : undefined}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2Icon />
                </Button>
              }
              title={`Delete ${c.name}?`}
              description="The category and its budgets are removed. Only categories without expenses can be deleted."
              successMessage="Category deleted"
              onConfirm={() => deleteCategory({ id: c.id })}
            />
          )}
        </li>
      ))}
    </ul>
  )
}
