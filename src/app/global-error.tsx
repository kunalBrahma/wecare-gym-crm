"use client"

import "./globals.css"
import { TriangleAlertIcon } from "lucide-react"

import { InlineScript } from "@/components/shared/inline-script"
import { Button } from "@/components/ui/button"
import { APP_NAME } from "@/lib/brand"
import { THEME_SCRIPT } from "@/lib/theme-script"

/** Last-resort boundary for errors in the root layout. Renders its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>{`Something went wrong · ${APP_NAME}`}</title>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="flex min-h-svh items-center justify-center bg-background p-4 font-sans text-foreground antialiased">
        <main className="flex max-w-sm flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted">
            <TriangleAlertIcon className="size-6" />
          </span>
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground">
            The app hit an unexpected error. Try again, and if it keeps happening, share this reference with your admin.
          </p>
          {digest && <code className="rounded bg-muted px-2 py-1 font-mono text-sm">{digest}</code>}
          <Button onClick={() => retry()}>Try again</Button>
        </main>
      </body>
    </html>
  )
}
