import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { MemberForm } from "@/components/members/member-form"
import { PageHeader } from "@/components/shared/page-header"
import { requireAccess } from "@/lib/dal"
import { db } from "@/lib/db"
import { toDateInput } from "@/lib/format"
import { GENDERS, type Gender } from "@/lib/constants"
import { memberPhotoUrl } from "@/lib/uploads"

export const metadata: Metadata = { title: "Edit member" }

export default async function EditMemberPage(props: PageProps<"/members/[id]/edit">) {
  await requireAccess("members:update")
  const { id } = await props.params
  const member = await db.member.findFirst({ where: { id, deletedAt: null } })
  if (!member) notFound()

  const gender = (GENDERS as readonly string[]).includes(member.gender ?? "") ? (member.gender as Gender) : ""

  return (
    <>
      <PageHeader title={`Edit ${member.name}`} description={member.memberCode} />
      <MemberForm
        memberId={member.id}
        photoUrl={memberPhotoUrl(member.photo)}
        defaultValues={{
          name: member.name,
          phone: member.phone,
          email: member.email ?? "",
          gender,
          dateOfBirth: member.dateOfBirth ? toDateInput(member.dateOfBirth) : "",
          address: member.address ?? "",
          emergencyName: member.emergencyName ?? "",
          emergencyPhone: member.emergencyPhone ?? "",
          joinedAt: toDateInput(member.joinedAt),
        }}
      />
    </>
  )
}
