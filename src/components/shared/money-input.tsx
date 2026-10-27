"use client"

import type * as React from "react"

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"

/** Rupee amount input. `value` is rupees as a number (NaN while empty). */
export function MoneyInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: number | undefined
  onChange: (value: number) => void
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>₹</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        {...props}
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        value={value === undefined || Number.isNaN(value) ? "" : value}
        onChange={(event) => onChange(event.target.value === "" ? Number.NaN : event.target.valueAsNumber)}
      />
    </InputGroup>
  )
}
