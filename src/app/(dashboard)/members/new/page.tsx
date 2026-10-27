import type { Metadata } from "next"

import { MemberForm } from "@/components/members/member-form"
import { PageHeader } from "@/components/shared/page-header"
import { requireAccess } from "@/lib/dal"
import { toDateInput } from "@/lib/format"

export const metadata: Metadata = { title: "Add member" }

export default async function NewMemberPage() {
  await requireAccess("members:create")
  return (
    <>
      <PageHeader title="Add member" description="A member code is assigned automatically." />
      <MemberForm
        defaultValues={{
          name: "",
          phone: "",
          email: "",
          gender: "",
          dateOfBirth: "",
          address: "",
          emergencyName: "",
          emergencyPhone: "",
          joinedAt: toDateInput(new Date()),
        }}
      />
    </>
  )
}
