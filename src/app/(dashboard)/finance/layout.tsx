import { FinanceNav } from "@/components/finance/finance-nav"
import { requireAccess } from "@/lib/dal"

export default async function FinanceLayout({ children }: LayoutProps<"/finance">) {
  await requireAccess("finance:read")
  return (
    <>
      <FinanceNav />
      {children}
    </>
  )
}
