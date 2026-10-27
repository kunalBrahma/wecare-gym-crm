import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/attendance">) {
  await requireAccess("attendance:read")
  return children
}
