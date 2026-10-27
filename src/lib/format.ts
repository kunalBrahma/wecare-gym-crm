import { format } from "date-fns"
import { TZDate } from "@date-fns/tz"

export const TIME_ZONE = "Asia/Kolkata"

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatINR(paise: number): string {
  return inrFormatter.format(paise / 100)
}

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100)
}

export function toRupees(paise: number): number {
  return paise / 100
}

export function toIST(date: Date | string | number): TZDate {
  return new TZDate(new Date(date), TIME_ZONE)
}

export function formatDate(date: Date | string | number, pattern = "dd MMM yyyy"): string {
  return format(toIST(date), pattern)
}

export function formatDateTime(date: Date | string | number): string {
  return format(toIST(date), "dd MMM yyyy, hh:mm a")
}

export function formatTime(date: Date | string | number): string {
  return format(toIST(date), "hh:mm a")
}

/** UTC instant for 00:00 IST on the given IST calendar day. */
export function istStartOfDay(year: number, month: number, day: number): Date {
  return new Date(new TZDate(year, month, day, 0, 0, 0, 0, TIME_ZONE).getTime())
}

/** The IST calendar day of `date` as a midnight-UTC Date, for `@db.Date` columns. */
export function istDateOnly(date: Date = new Date()): Date {
  const ist = toIST(date)
  return new Date(Date.UTC(ist.getFullYear(), ist.getMonth(), ist.getDate()))
}

/** [start, end) UTC instants covering one IST calendar day. */
export function istDayRange(date: Date = new Date()): { start: Date; end: Date } {
  const ist = toIST(date)
  return {
    start: istStartOfDay(ist.getFullYear(), ist.getMonth(), ist.getDate()),
    end: istStartOfDay(ist.getFullYear(), ist.getMonth(), ist.getDate() + 1),
  }
}

/** [start, end) UTC instants covering one IST calendar month. `month` is 1-12. */
export function istMonthRange(year: number, month: number): { start: Date; end: Date } {
  return {
    start: istStartOfDay(year, month - 1, 1),
    end: istStartOfDay(year, month, 1),
  }
}

/** Current IST month, 1-12. */
export function currentIstMonth(): { year: number; month: number } {
  const ist = toIST(new Date())
  return { year: ist.getFullYear(), month: ist.getMonth() + 1 }
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}
