"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { createEmployee, removeEmployeePhoto, updateEmployee, updateEmployeePhoto } from "@/actions/employees"
import { DesignationField } from "@/components/employees/designation-field"
import { DatePicker } from "@/components/shared/date-picker"
import { MoneyInput } from "@/components/shared/money-input"
import { PhoneInput } from "@/components/shared/phone-input"
import { type PhotoChange, PhotoPicker } from "@/components/shared/photo-picker"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { type EmployeeInput, employeeSchema } from "@/schemas/employee"

export function EmployeeForm({
  employeeId,
  defaultValues,
  photoUrl = null,
}: {
  employeeId?: string
  defaultValues: EmployeeInput
  photoUrl?: string | null
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [photo, setPhoto] = useState<PhotoChange>({ kind: "keep" })
  const form = useForm<EmployeeInput>({ resolver: zodResolver(employeeSchema), defaultValues })
  const name = useWatch({ control: form.control, name: "name" })
  const thisYear = new Date().getFullYear()

  async function applyPhoto(id: string) {
    if (photo.kind === "keep") return
    const result =
      photo.kind === "set" ? await updateEmployeePhoto({ id, photo: photo.file }) : await removeEmployeePhoto({ id })
    if (!result.success) toast.error(`Details saved, but the photo was not: ${result.error}`)
  }

  function onSubmit(values: EmployeeInput) {
    startTransition(async () => {
      if (employeeId) {
        const result = await updateEmployee({ ...values, id: employeeId })
        if (!result.success) return void toast.error(result.error)
        await applyPhoto(employeeId)
        toast.success("Employee updated")
        router.push(`/employees/${employeeId}`)
      } else {
        const result = await createEmployee(values)
        if (!result.success) return void toast.error(result.error)
        await applyPhoto(result.data.id)
        toast.success(`Employee added as ${result.data.employeeCode}`)
        router.push(`/employees/${result.data.id}`)
      }
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <PhotoPicker name={name} currentUrl={photoUrl} value={photo} onChange={setPhoto} disabled={pending} />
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
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="phone"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="phone">Mobile</FieldLabel>
                      <PhoneInput {...field} id="phone" placeholder="98765 43210" aria-invalid={fieldState.invalid} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="email">Email (optional)</FieldLabel>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        id="email"
                        type="email"
                        autoComplete="off"
                        aria-invalid={fieldState.invalid}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
              <Controller
                control={form.control}
                name="address"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="address">Address (optional)</FieldLabel>
                    <Textarea {...field} value={field.value ?? ""} id="address" rows={3} aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment</CardTitle>
            <CardDescription>Salary is used for monthly payouts in Finance.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Controller
                control={form.control}
                name="designation"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="designation">Designation</FieldLabel>
                    <DesignationField
                      id="designation"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="salary"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="salary">Monthly salary</FieldLabel>
                      <MoneyInput
                        id="salary"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value}
                        onChange={field.onChange}
                        aria-invalid={fieldState.invalid}
                      />
                      <FieldDescription>Gross amount per month.</FieldDescription>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="joinedAt"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="joinedAt">Joined on</FieldLabel>
                      <DatePicker
                        id="joinedAt"
                        value={field.value}
                        onChange={field.onChange}
                        fromYear={thisYear - 30}
                        toYear={thisYear}
                        invalid={fieldState.invalid}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
            </FieldGroup>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" asChild>
          <Link href={employeeId ? `/employees/${employeeId}` : "/employees"}>Cancel</Link>
        </Button>
        <SubmitButton pending={pending}>{employeeId ? "Save changes" : "Add employee"}</SubmitButton>
      </div>
    </form>
  )
}
