import { format, formatDistanceStrict } from "date-fns"
import { TZDate } from "@date-fns/tz"

export const TIME_ZONE = "Asia/Kolkata"

const inrWhole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })
const inrPaise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 })

/** ₹1,500 for whole rupees, ₹999.50 when there are paise. */
export function formatINR(paise: number): string {
  return (paise % 100 === 0 ? inrWhole : inrPaise).format(paise / 100)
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

/** "yyyy-MM-dd" (an IST calendar day) -> UTC instant of 00:00 IST that day. */
export function dateInputToIST(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return istStartOfDay(year, month - 1, day)
}

/** Date -> "yyyy-MM-dd" for the IST calendar day it falls on. */
export function toDateInput(date: Date | string | number): string {
  return format(toIST(date), "yyyy-MM-dd")
}

/** `end` is exclusive (00:00 IST the day after); returns the last valid IST day. */
export function lastValidDay(end: Date | string | number): Date {
  return new Date(new Date(end).getTime() - 1)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

/** Formats a `@db.Date` calendar day (stored as UTC midnight) without shifting it. */
export function formatDay(day: Date | string, pattern = "dd MMM yyyy"): string {
  return format(new TZDate(new Date(day), "UTC"), pattern)
}

/** "today", "26 days", "3 months", "2 years" since `since` (whole units, rounded down). */
export function tenure(since: Date, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - since.getTime()) / 86_400_000)
  if (days < 1) return "today"
  const unit = days < 30 ? "day" : days < 365 ? "month" : "year"
  return formatDistanceStrict(since, now, { unit, roundingMethod: "floor" })
}

/** "HH:mm" in IST, for time inputs. */
export function toTimeInput(date: Date | string | number): string {
  return format(toIST(date), "HH:mm")
}
