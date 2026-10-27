import type { Metadata } from "next"
import { ConstructionIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { requireAccess } from "@/lib/dal"

export const metadata: Metadata = { title: "Memberships" }

export default async function Page() {
  await requireAccess("memberships:read")
  return (
    <>
      <PageHeader title="Memberships" />
      <EmptyState icon={ConstructionIcon} title="Not built yet" description="This module arrives in Phase 3." />
    </>
  )
}
