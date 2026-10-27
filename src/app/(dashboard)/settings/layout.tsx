import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/settings">) {
  await requireAccess("settings:read")
  return children
}
