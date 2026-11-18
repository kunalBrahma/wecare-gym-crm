"use client"

import type * as React from "react"

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"

export function PhoneInput(props: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>+91</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput {...props} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={16} />
    </InputGroup>
  )
}
