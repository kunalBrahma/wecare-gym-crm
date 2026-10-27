import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DumbbellIcon } from "lucide-react"

import { LoginForm } from "@/components/auth/login-form"
import { getCurrentUser } from "@/lib/dal"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage(props: PageProps<"/login">) {
  const user = await getCurrentUser()
  if (user) redirect("/")

  const { callbackUrl, error } = await props.searchParams
  const callback = typeof callbackUrl === "string" ? callbackUrl : undefined

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center font-medium">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <DumbbellIcon className="size-4" />
          </div>
          WeCare Gym CRM
        </div>
        <LoginForm callbackUrl={callback} sessionExpired={error === "session"} />
      </div>
    </main>
  )
}
