"use client"

import { TriangleAlertIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined

  return (
    <EmptyState
      icon={TriangleAlertIcon}
      title="Something went wrong"
      description={digest ? `Error reference: ${digest}` : "This page failed to load."}
    >
      <Button onClick={() => retry()}>Try again</Button>
    </EmptyState>
  )
}
