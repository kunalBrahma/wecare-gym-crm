"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import { updatePermissions } from "@/actions/admin"
import { PermissionMatrix } from "@/components/admin/permission-matrix"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { PermissionKey } from "@/lib/permissions"

export function PermissionsEditor({
  userId,
  initial,
}: {
  userId: string
  initial: PermissionKey[]
}) {
  const [saved, setSaved] = useState(initial)
  const [value, setValue] = useState(initial)
  const [pending, startTransition] = useTransition()

  const dirty = value.length !== saved.length || value.some((k) => !saved.includes(k))

  function save() {
    startTransition(async () => {
      const result = await updatePermissions({ id: userId, permissions: value })
      if (result.success) {
        setSaved(value)
        toast.success("Permissions saved")
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <PermissionMatrix value={value} onChange={setValue} disabled={pending} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={!dirty || pending} onClick={() => setValue(saved)}>
          Discard changes
        </Button>
        <Button type="button" disabled={!dirty || pending} onClick={save}>
          {pending && <Spinner />}
          Save permissions
        </Button>
      </div>
    </div>
  )
}
