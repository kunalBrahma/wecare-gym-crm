import Link from "next/link"
import { SearchXIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <EmptyState icon={SearchXIcon} title="Not found" description="This record does not exist or was deleted.">
      <Button asChild variant="outline">
        <Link href="/">Back to dashboard</Link>
      </Button>
    </EmptyState>
  )
}
