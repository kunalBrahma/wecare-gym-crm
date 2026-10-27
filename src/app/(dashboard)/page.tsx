import { LayoutDashboardIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { requireUser } from "@/lib/dal"

export default async function DashboardPage() {
  const user = await requireUser()
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Here is what is happening at the gym today." />
      <EmptyState
        icon={LayoutDashboardIcon}
        title="Dashboard coming soon"
        description="Stats, charts and recent activity arrive in Phase 7."
      />
    </>
  )
}
