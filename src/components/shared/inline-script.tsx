/**
 * Inline script that runs during HTML parsing. React warns when it renders a
 * <script> on the client, so the client copy is made inert (text/plain);
 * suppressHydrationWarning covers the type difference. See the Next.js guide
 * "Preventing flash before hydration".
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
