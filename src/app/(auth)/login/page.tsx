import type { Metadata } from "next"
import { redirect } from "next/navigation"
import {
  CalendarCheckIcon,
  DumbbellIcon,
  type LucideIcon,
  ShieldCheckIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"

import { LoginForm } from "@/components/auth/login-form"
import { GYM_NAME, SITE_URL } from "@/lib/brand"
import { ModeToggle } from "@/components/layout/mode-toggle"
import { getCurrentUser } from "@/lib/dal"

export const metadata: Metadata = { title: "Sign in" }

const HIGHLIGHTS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: UsersIcon,
    title: "Members and memberships",
    description: "Plans, renewals and expiry reminders in one list.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Attendance",
    description: "Fast front-desk check-in for members and staff.",
  },
  {
    icon: WalletIcon,
    title: "Finance",
    description: "Income, expenses and monthly budgets at a glance.",
  },
]

export default async function LoginPage(props: PageProps<"/login">) {
  const user = await getCurrentUser()
  if (user) redirect("/")

  const { callbackUrl, error } = await props.searchParams
  const callback = typeof callbackUrl === "string" ? callbackUrl : undefined

  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="dark hidden flex-col justify-between border-r bg-sidebar p-10 text-sidebar-foreground lg:flex xl:p-14">
        <Brand />

        <div className="max-w-md space-y-10">
          <div className="space-y-4">
            <h2 className="text-4xl font-semibold leading-tight">Run your gym from one place.</h2>
            <p className="text-lg text-muted-foreground">
              Members, staff, attendance and money, kept in sync for the whole front desk.
            </p>
          </div>
          <ul className="space-y-6">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent">
                  <Icon className="size-5" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-base font-medium">{title}</p>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheckIcon className="size-4" />
          Staff access only. Activity is logged.
        </p>
      </section>

      <section className="flex flex-col px-4 py-8 sm:px-8 lg:px-16">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Brand />
          </div>
          <ModeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold">Sign in</h1>
              <p className="text-base text-muted-foreground">
                {error === "session"
                  ? "Your session ended. Sign in again to continue."
                  : "Use the staff account your admin gave you."}
              </p>
            </div>
            <LoginForm callbackUrl={callback} />
            <p className="text-sm text-muted-foreground">
              Forgot your password? Ask your gym admin to reset it.
            </p>
          </div>
        </div>
        <p className="text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()}{" "}
          <a href={SITE_URL} className="underline-offset-4 hover:underline">
            {GYM_NAME}
          </a>
        </p>
      </section>
    </main>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-lg bg-foreground text-background">
        <DumbbellIcon className="size-5" />
      </span>
      <span className="text-lg font-semibold">{GYM_NAME}</span>
    </div>
  )
}
