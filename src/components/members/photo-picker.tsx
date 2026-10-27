"use client"

import { useEffect, useRef, useState } from "react"
import { CameraIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { MemberAvatar } from "@/components/members/member-avatar"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { resizeImage } from "@/lib/resize-image"

export type PhotoChange = { kind: "keep" } | { kind: "set"; file: File; previewUrl: string } | { kind: "remove" }

/** Optional photo field for the member form. The upload happens after the member is saved. */
export function PhotoPicker({
  name,
  currentUrl,
  value,
  onChange,
  disabled,
}: {
  name: string
  currentUrl: string | null
  value: PhotoChange
  onChange: (change: PhotoChange) => void
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [processing, setProcessing] = useState(false)

  // Free the preview blob when it is replaced or the form unmounts.
  useEffect(() => {
    return () => {
      if (value.kind === "set") URL.revokeObjectURL(value.previewUrl)
    }
  }, [value])

  const shownUrl = value.kind === "set" ? value.previewUrl : value.kind === "remove" ? null : currentUrl

  async function onFile(file: File | undefined) {
    if (!file) return
    setProcessing(true)
    try {
      const resized = await resizeImage(file)
      onChange({ kind: "set", file: resized, previewUrl: URL.createObjectURL(resized) })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not use that image.")
    } finally {
      setProcessing(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="flex items-center gap-4">
      <MemberAvatar name={name || "?"} photoUrl={shownUrl} size="lg" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={disabled || processing}
            onClick={() => inputRef.current?.click()}
          >
            {processing ? <Spinner /> : <CameraIcon />}
            {shownUrl ? "Change photo" : "Add photo"}
          </Button>
          {shownUrl && (
            <Button
              type="button"
              variant="ghost"
              disabled={disabled || processing}
              onClick={() => onChange(currentUrl ? { kind: "remove" } : { kind: "keep" })}
            >
              <XIcon />
              Remove
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">Optional. JPG, PNG or WebP; cropped to a square.</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => void onFile(event.target.files?.[0])}
      />
    </div>
  )
}
