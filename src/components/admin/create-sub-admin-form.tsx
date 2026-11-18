"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { createSubAdmin } from "@/actions/admin"
import { PermissionMatrix } from "@/components/admin/permission-matrix"
import { PasswordInput } from "@/components/shared/password-input"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { PermissionKey } from "@/lib/permissions"
import { type CreateSubAdminInput, createSubAdminSchema } from "@/schemas/user"

export function CreateSubAdminForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useForm<CreateSubAdminInput>({
    resolver: zodResolver(createSubAdminSchema),
    defaultValues: { name: "", email: "", password: "", permissions: [] },
  })

  function onSubmit(values: CreateSubAdminInput) {
    startTransition(async () => {
      const result = await createSubAdmin(values)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Sub admin created")
      router.push(`/admin/${result.data.id}`)
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>They sign in with this email and password.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="name">Full name</FieldLabel>
                    <Input {...field} id="name" autoComplete="off" aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      {...field}
                      id="email"
                      type="email"
                      autoComplete="off"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="password"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="password">Temporary password</FieldLabel>
                    <PasswordInput
                      {...field}
                      id="password"
                      autoComplete="new-password"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>At least 8 characters. Share it with them privately.</FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
            <CardDescription>Pick a preset or choose exactly what they can do.</CardDescription>
          </CardHeader>
          <CardContent>
            <Controller
              control={form.control}
              name="permissions"
              render={({ field }) => (
                <PermissionMatrix
                  value={field.value as PermissionKey[]}
                  onChange={field.onChange}
                  disabled={pending}
                />
              )}
            />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" asChild>
          <Link href="/admin">Cancel</Link>
        </Button>
        <SubmitButton pending={pending}>Create sub admin</SubmitButton>
      </div>
    </form>
  )
}
