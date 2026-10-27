import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/employees">) {
  await requireAccess("employees:read")
  return children
}
