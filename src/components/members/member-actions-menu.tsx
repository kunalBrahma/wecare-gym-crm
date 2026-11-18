"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react"

import { deleteMember } from "@/actions/members"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function MemberActionsMenu({
  memberId,
  memberName,
  canEdit,
  canDelete,
}: {
  memberId: string
  memberName: string
  canEdit: boolean
  canDelete: boolean
}) {
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (!canEdit && !canDelete) return null

  return (
    <>
      {canEdit && (
        <Button variant="outline" className="flex-1" asChild>
          <Link href={`/members/${memberId}/edit`}>
            <PencilIcon />
            Edit
          </Link>
        </Button>
      )}
      {canDelete && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="More actions">
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
              <Trash2Icon />
              Delete member
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${memberName}?`}
        description="The member is removed from lists and check-in. Their payments and attendance stay in reports."
        successMessage={`${memberName} deleted`}
        onConfirm={async () => {
          const result = await deleteMember({ id: memberId })
          if (result.success) router.push("/members")
          return result
        }}
      />
    </>
  )
}
