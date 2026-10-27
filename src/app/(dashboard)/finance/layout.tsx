import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/finance">) {
  await requireAccess("finance:read")
  return children
}
