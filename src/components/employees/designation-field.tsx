"use client"

import { useRef, useState } from "react"

import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DESIGNATIONS } from "@/lib/constants"

const OTHER = "__other__"

/** Common designations in a select, with "Other" for a custom title. */
export function DesignationField({
  id,
  value,
  onChange,
  onBlur,
  invalid,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  invalid: boolean
}) {
  const known = (DESIGNATIONS as readonly string[]).includes(value)
  const [custom, setCustom] = useState(Boolean(value) && !known)
  const inputRef = useRef<HTMLInputElement>(null)
  const focusCustom = useRef(false)

  return (
    <div className="flex flex-col gap-2">
      <Select
        value={custom ? OTHER : value || undefined}
        onValueChange={(next) => {
          if (next === OTHER) {
            setCustom(true)
            focusCustom.current = true
            onChange("")
          } else {
            setCustom(false)
            onChange(next)
          }
        }}
      >
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid && !custom}>
          <SelectValue placeholder="Select a role" />
        </SelectTrigger>
        <SelectContent
          onCloseAutoFocus={(event) => {
            // Radix returns focus to the trigger on close; send it to the new text box instead.
            if (!focusCustom.current) return
            focusCustom.current = false
            event.preventDefault()
            inputRef.current?.focus()
          }}
        >
          {DESIGNATIONS.map((d) => (
            <SelectItem key={d} value={d}>
              {d}
            </SelectItem>
          ))}
          <SelectItem value={OTHER}>Other…</SelectItem>
        </SelectContent>
      </Select>
      {custom && (
        <Input
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder="e.g. Yoga instructor"
          aria-label="Custom designation"
          aria-invalid={invalid}
        />
      )}
    </div>
  )
}
