import { Badge } from "@/components/ui/badge"
import type { MemberStatus } from "@/generated/prisma/enums"
import { MEMBER_STATUS_LABELS, MEMBER_STATUS_VARIANT } from "@/lib/constants"

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  return <Badge variant={MEMBER_STATUS_VARIANT[status]}>{MEMBER_STATUS_LABELS[status]}</Badge>
}
