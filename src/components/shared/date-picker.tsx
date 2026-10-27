"use client"

import { useState } from "react"
import { format, parse } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const VALUE_FORMAT = "yyyy-MM-dd"

/** Date picker whose value is a "yyyy-MM-dd" calendar day ("" when empty). */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Pick a date",
  disabled,
  invalid,
  fromYear,
  toYear,
  clearable,
  defaultMonth,
  maxDate,
}: {
  id?: string
  value: string | undefined
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  fromYear?: number
  toYear?: number
  clearable?: boolean
  /** Month shown when nothing is selected yet. */
  defaultMonth?: Date
  /** Latest selectable day, "yyyy-MM-dd". */
  maxDate?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? parse(value, VALUE_FORMAT, new Date()) : undefined
  const thisYear = new Date().getFullYear()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid}
          className={cn(
            "w-full justify-start font-normal aria-invalid:border-destructive",
            !selected && "text-muted-foreground",
          )}
        >
          <CalendarIcon />
          {selected ? format(selected, "dd MMM yyyy") : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? defaultMonth}
          captionLayout="dropdown"
          startMonth={new Date(fromYear ?? thisYear - 10, 0)}
          endMonth={new Date(toYear ?? thisYear + 2, 11)}
          disabled={maxDate ? { after: parse(maxDate, VALUE_FORMAT, new Date()) } : undefined}
          onSelect={(date) => {
            onChange(date ? format(date, VALUE_FORMAT) : "")
            setOpen(false)
          }}
        />
        {clearable && value && (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
            >
              Clear
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
