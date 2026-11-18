"use client"

import { UserCheckIcon, UserXIcon } from "lucide-react"

import { setUserActive } from "@/actions/admin"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Button } from "@/components/ui/button"

export function UserStatusButton({
  userId,
  userName,
  isActive,
  disabledReason,
}: {
  userId: string
  userName: string
  isActive: boolean
  disabledReason?: string
}) {
  if (disabledReason) {
    return (
      <Button variant="outline" disabled title={disabledReason}>
        <UserXIcon />
        Deactivate
      </Button>
    )
  }

  return isActive ? (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="text-destructive hover:text-destructive">
          <UserXIcon />
          Deactivate
        </Button>
      }
      title={`Deactivate ${userName}?`}
      description="They are signed out on their next request and cannot sign in until you activate them again. Their history is kept."
      confirmLabel="Deactivate"
      successMessage={`${userName} deactivated`}
      onConfirm={() => setUserActive({ id: userId, isActive: false })}
    />
  ) : (
    <ConfirmDialog
      trigger={
        <Button variant="outline">
          <UserCheckIcon />
          Activate
        </Button>
      }
      title={`Activate ${userName}?`}
      description="They can sign in again with their current password."
      confirmLabel="Activate"
      destructive={false}
      successMessage={`${userName} activated`}
      onConfirm={() => setUserActive({ id: userId, isActive: true })}
    />
  )
}
