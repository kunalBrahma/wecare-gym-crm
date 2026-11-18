import { cn } from "cn"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/lib/format"

const SIZES = {
  sm: { box: "size-9", text: "text-sm" },
  md: { box: "size-12", text: "text-base" },
  lg: { box: "size-20 sm:size-24", text: "text-2xl" },
  xl: { box: "size-24 sm:size-28", text: "text-3xl" },
} as const

export function PersonAvatar({
  name,
  photoUrl,
  size = "sm",
  className,
}: {
  name: string
  photoUrl: string | null
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <Avatar className={cn(SIZES[size].box, className)}>
      {photoUrl && <AvatarImage src={photoUrl} alt="" className="object-cover" />}
      <AvatarFallback className={cn("font-medium", SIZES[size].text)}>{initials(name)}</AvatarFallback>
    </Avatar>
  )
}
