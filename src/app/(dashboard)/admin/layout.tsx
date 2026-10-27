import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/admin">) {
  await requireAccess("ADMIN_ONLY")
  return children
}
