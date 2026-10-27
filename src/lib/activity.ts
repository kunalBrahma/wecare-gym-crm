const ACTION_LABELS: Record<string, string> = {
  "user.create": "Created staff account",
  "user.update": "Updated staff details",
  "user.permissions": "Changed permissions",
  "user.activate": "Activated staff account",
  "user.deactivate": "Deactivated staff account",
  "user.password_reset": "Reset a password",
}

export function describeAction(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action]
  const [entity, verb] = action.split(".")
  return [verb?.replace(/_/g, " "), entity].filter(Boolean).join(" ").replace(/^./, (c) => c.toUpperCase())
}

export const ENTITY_LABELS: Record<string, string> = {
  user: "Staff account",
  member: "Member",
  membership: "Membership",
  plan: "Plan",
  payment: "Payment",
  employee: "Employee",
  attendance: "Attendance",
  expense: "Expense",
  budget: "Budget",
  category: "Category",
  salary: "Salary payout",
  settings: "Settings",
}
