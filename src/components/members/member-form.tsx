"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { createMember, removeMemberPhoto, updateMember, updateMemberPhoto } from "@/actions/members"
import { type PhotoChange, PhotoPicker } from "@/components/members/photo-picker"
import { DatePicker } from "@/components/shared/date-picker"
import { PhoneInput } from "@/components/shared/phone-input"
import { SubmitButton } from "@/components/shared/submit-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { GENDER_LABELS, GENDERS } from "@/lib/constants"
import { type MemberInput, memberSchema } from "@/schemas/member"

export function MemberForm({
  memberId,
  defaultValues,
  photoUrl = null,
}: {
  memberId?: string
  defaultValues: MemberInput
  photoUrl?: string | null
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [photo, setPhoto] = useState<PhotoChange>({ kind: "keep" })
  const form = useForm<MemberInput>({ resolver: zodResolver(memberSchema), defaultValues })
  const name = useWatch({ control: form.control, name: "name" })
  const thisYear = new Date().getFullYear()

  async function applyPhoto(id: string) {
    if (photo.kind === "keep") return
    const result = photo.kind === "set" ? await updateMemberPhoto({ id, photo: photo.file }) : await removeMemberPhoto({ id })
    if (!result.success) toast.error(`Details saved, but the photo was not: ${result.error}`)
  }

  function onSubmit(values: MemberInput) {
    startTransition(async () => {
      if (memberId) {
        const result = await updateMember({ ...values, id: memberId })
        if (!result.success) return void toast.error(result.error)
        await applyPhoto(memberId)
        toast.success("Member updated")
        router.push(`/members/${memberId}`)
      } else {
        const result = await createMember(values)
        if (!result.success) return void toast.error(result.error)
        await applyPhoto(result.data.id)
        toast.success(`Member added as ${result.data.memberCode}`)
        router.push(`/members/${result.data.id}`)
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
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="gender">Gender (optional)</FieldLabel>
                      <Select value={field.value || undefined} onValueChange={field.onChange}>
                        <SelectTrigger id="gender" className="w-full">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {GENDERS.map((g) => (
                            <SelectItem key={g} value={g}>
                              {GENDER_LABELS[g]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="dob">Date of birth (optional)</FieldLabel>
                      <DatePicker
                        id="dob"
                        value={field.value}
                        onChange={field.onChange}
                        fromYear={thisYear - 90}
                        toYear={thisYear}
                        defaultMonth={new Date(thisYear - 25, 0)}
                        invalid={fieldState.invalid}
                        clearable
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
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
                      fromYear={thisYear - 20}
                      toYear={thisYear}
                      invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Address and emergency contact</CardTitle>
            <CardDescription>All optional, but useful when something goes wrong.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Controller
                control={form.control}
                name="address"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="address">Address</FieldLabel>
                    <Textarea {...field} value={field.value ?? ""} id="address" rows={3} aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="emergencyName"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="emergencyName">Contact name</FieldLabel>
                      <Input {...field} value={field.value ?? ""} id="emergencyName" aria-invalid={fieldState.invalid} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="emergencyPhone"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="emergencyPhone">Contact mobile</FieldLabel>
                      <PhoneInput
                        {...field}
                        value={field.value ?? ""}
                        id="emergencyPhone"
                        aria-invalid={fieldState.invalid}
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
          <Link href={memberId ? `/members/${memberId}` : "/members"}>Cancel</Link>
        </Button>
        <SubmitButton pending={pending}>{memberId ? "Save changes" : "Add member"}</SubmitButton>
      </div>
    </form>
  )
}
