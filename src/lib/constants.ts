import type { AttendanceStatus, EmployeeStatus, MemberStatus, PaymentMethod } from "@/generated/prisma/enums"

export const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "BANK_TRANSFER"] as const satisfies readonly PaymentMethod[]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
}

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const
export type Gender = (typeof GENDERS)[number]

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Male",
  FEMALE: "Female",
  OTHER: "Other",
}

export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  ACTIVE: "Active",
  EXPIRED: "Expired",
  FROZEN: "Frozen",
  INACTIVE: "No plan",
}

export const MEMBER_STATUS_VARIANT: Record<MemberStatus, "default" | "secondary" | "destructive" | "outline"> = {
  ACTIVE: "default",
  EXPIRED: "destructive",
  FROZEN: "secondary",
  INACTIVE: "outline",
}

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  ACTIVE: "Active",
  ON_LEAVE: "On leave",
  TERMINATED: "Terminated",
}

export const EXPIRING_WINDOW_DAYS = 7

export const EMPLOYEE_STATUS_VARIANT: Record<EmployeeStatus, "default" | "secondary" | "destructive" | "outline"> = {
  ACTIVE: "default",
  ON_LEAVE: "secondary",
  TERMINATED: "destructive",
}

export const DESIGNATIONS = [
  "Trainer",
  "Personal trainer",
  "Receptionist",
  "Manager",
  "Nutritionist",
  "Cleaner",
  "Security",
] as const

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  HALF_DAY: "Half day",
  LEAVE: "Leave",
}

export const ATTENDANCE_STATUS_VARIANT: Record<AttendanceStatus, "default" | "secondary" | "destructive" | "outline"> = {
  PRESENT: "default",
  HALF_DAY: "secondary",
  LEAVE: "outline",
  ABSENT: "destructive",
}

export const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const
