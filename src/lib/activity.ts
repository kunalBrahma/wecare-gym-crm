const ACTION_LABELS: Record<string, string> = {
  "user.create": "Created staff account",
  "user.update": "Updated staff details",
  "user.permissions": "Changed permissions",
  "user.activate": "Activated staff account",
  "user.deactivate": "Deactivated staff account",
  "user.password_reset": "Reset a password",
  "plan.create": "Created a plan",
  "plan.update": "Updated a plan",
  "plan.delete": "Deleted a plan",
  "member.create": "Added a member",
  "member.update": "Updated a member",
  "member.delete": "Deleted a member",
  "member.photo": "Changed a member photo",
  "member.photo_remove": "Removed a member photo",
  "membership.create": "Sold a membership",
  "employee.create": "Added an employee",
  "employee.update": "Updated an employee",
  "employee.status": "Changed employee status",
  "employee.delete": "Deleted an employee",
  "employee.photo": "Changed an employee photo",
  "employee.photo_remove": "Removed an employee photo",
  "attendance.check_in": "Checked in",
  "attendance.check_out": "Checked out",
  "attendance.mark": "Marked attendance",
  "attendance.correct": "Corrected attendance",
  "attendance.delete": "Deleted a check-in",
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
