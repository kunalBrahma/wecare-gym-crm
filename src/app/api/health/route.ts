import { db } from "@/lib/db"

// Used by the Docker HEALTHCHECK, the compose healthcheck and the deploy job.
// Public (the proxy skips /api) and never cached.
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`
    return Response.json({ status: "ok", db: "up" }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("health check: database unreachable", error)
    return Response.json({ status: "error", db: "down" }, { status: 503, headers: { "Cache-Control": "no-store" } })
  }
}
