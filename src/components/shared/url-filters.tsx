"use client"

import type { Route } from "next"
import { useEffect, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"

function useSetParam() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  function setParam(key: string, value: string | undefined) {
    const params = new URLSearchParams(searchParams)
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete("page")
    const query = params.toString()
    startTransition(() => {
      router.replace((query ? `${pathname}?${query}` : pathname) as Route, { scroll: false })
    })
  }

  return { setParam, pending, searchParams }
}

export function SearchInput({
  placeholder = "Search",
  paramKey = "q",
}: {
  placeholder?: string
  paramKey?: string
}) {
  const { setParam, pending, searchParams } = useSetParam()
  const current = searchParams.get(paramKey) ?? ""
  const [value, setValue] = useState(current)

  useEffect(() => {
    if (value.trim() === current) return
    const id = setTimeout(() => setParam(paramKey, value.trim() || undefined), 300)
    return () => clearTimeout(id)
  })

  return (
    <InputGroup className="w-full sm:max-w-xs">
      <InputGroupInput
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
    </InputGroup>
  )
}

const ALL = "__all__"

export function SelectFilter({
  paramKey,
  options,
  allLabel = "All",
  label,
}: {
  paramKey: string
  options: { value: string; label: string }[]
  allLabel?: string
  label: string
}) {
  const { setParam, searchParams } = useSetParam()
  const value = searchParams.get(paramKey) ?? ALL

  return (
    <Select value={value} onValueChange={(next) => setParam(paramKey, next === ALL ? undefined : next)}>
      <SelectTrigger className="w-full sm:w-44" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
