"use client"

import { useRef, useTransition } from "react"
import { CameraIcon, ImageUpIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { removeEmployeePhoto, updateEmployeePhoto } from "@/actions/employees"
import { removeMemberPhoto, updateMemberPhoto } from "@/actions/members"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { resizeImage } from "@/lib/resize-image"

const ACTIONS = {
  member: { upload: updateMemberPhoto, remove: removeMemberPhoto },
  employee: { upload: updateEmployeePhoto, remove: removeEmployeePhoto },
}

/** Large profile avatar; staff who can edit the record get a camera button to change it in place. */
export function PhotoEditor({
  kind,
  ownerId,
  name,
  photoUrl,
  canEdit,
}: {
  kind: keyof typeof ACTIONS
  ownerId: string
  name: string
  photoUrl: string | null
  canEdit: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, startTransition] = useTransition()

  function upload(file: File | undefined) {
    if (!file) return
    startTransition(async () => {
      try {
        const photo = await resizeImage(file)
        const result = await ACTIONS[kind].upload({ id: ownerId, photo })
        if (result.success) toast.success("Photo updated")
        else toast.error(result.error)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not use that image.")
      } finally {
        if (inputRef.current) inputRef.current.value = ""
      }
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await ACTIONS[kind].remove({ id: ownerId })
      if (result.success) toast.success("Photo removed")
      else toast.error(result.error)
    })
  }

  return (
    <div className="relative">
      <PersonAvatar name={name} photoUrl={photoUrl} size="xl" />
      {pending && (
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70">
          <Spinner className="size-6" />
        </div>
      )}
      {canEdit && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="secondary"
                disabled={pending}
                className="absolute right-0 bottom-0 size-10 rounded-full border-2 border-card shadow-sm md:size-9"
                aria-label={photoUrl ? "Change photo" : "Add photo"}
              >
                <CameraIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => inputRef.current?.click()}>
                <ImageUpIcon />
                {photoUrl ? "Upload new photo" : "Upload photo"}
              </DropdownMenuItem>
              {photoUrl && (
                <DropdownMenuItem variant="destructive" onSelect={remove}>
                  <Trash2Icon />
                  Remove photo
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => upload(event.target.files?.[0])}
          />
        </>
      )}
    </div>
  )
}
