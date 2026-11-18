import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/memberships">) {
  await requireAccess("memberships:read")
  return children
}
