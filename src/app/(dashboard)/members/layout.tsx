import { requireAccess } from "@/lib/dal"

export default async function Layout({ children }: LayoutProps<"/members">) {
  await requireAccess("members:read")
  return children
}
