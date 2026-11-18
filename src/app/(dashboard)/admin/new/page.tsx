import type { Metadata } from "next"

import { CreateSubAdminForm } from "@/components/admin/create-sub-admin-form"
import { PageHeader } from "@/components/shared/page-header"

export const metadata: Metadata = { title: "Add sub admin" }

export default function NewSubAdminPage() {
  return (
    <>
      <PageHeader title="Add sub admin" description="Create a staff login with limited access." />
      <CreateSubAdminForm />
    </>
  )
}
