import type * as React from "react"
import { MailIcon, PhoneIcon } from "lucide-react"
import { FaWhatsapp } from "react-icons/fa"

import { Button } from "@/components/ui/button"

function ContactButton({
  href,
  label,
  icon,
  external,
}: {
  href: string | null
  label: string
  icon: React.ReactNode
  external?: boolean
}) {
  // Explicit heights at every breakpoint: the base button sets md:h-8.
  const className = "h-16 flex-1 flex-col gap-1.5 px-2 md:h-16 [&_svg:not([class*='size-'])]:size-5"
  const content = (
    <>
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </>
  )
  if (!href) {
    return (
      <Button variant="outline" className={className} disabled aria-label={`${label} (not added)`}>
        {content}
      </Button>
    )
  }
  return (
    <Button variant="outline" className={className} asChild>
      <a href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
        {content}
      </a>
    </Button>
  )
}

/** Call / WhatsApp / Email for a 10-digit Indian mobile. */
export function ContactButtons({ phone, email }: { phone: string; email: string | null }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <ContactButton href={`tel:+91${phone}`} label="Call" icon={<PhoneIcon />} />
      <ContactButton href={`https://wa.me/91${phone}`} label="WhatsApp" icon={<FaWhatsapp aria-hidden />} external />
      <ContactButton href={email ? `mailto:${email}` : null} label="Email" icon={<MailIcon />} />
    </div>
  )
}

export function formatMobile(phone: string): string {
  return `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`
}
