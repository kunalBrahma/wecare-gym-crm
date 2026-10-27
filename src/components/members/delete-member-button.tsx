"use client"

import { useRouter } from "next/navigation"
import { Trash2Icon } from "lucide-react"

import { deleteMember } from "@/actions/members"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Button } from "@/components/ui/button"

export function DeleteMemberButton({ memberId, memberName }: { memberId: string; memberName: string }) {
  const router = useRouter()

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="text-destructive hover:text-destructive">
          <Trash2Icon />
          Delete
        </Button>
      }
      title={`Delete ${memberName}?`}
      description="The member is removed from lists and check-in. Their payments and attendance stay in reports."
      successMessage={`${memberName} deleted`}
      onConfirm={async () => {
        const result = await deleteMember({ id: memberId })
        if (result.success) router.push("/members")
        return result
      }}
    />
  )
}
