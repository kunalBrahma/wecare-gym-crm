import "server-only"
import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "@/generated/prisma/client"

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
  return new PrismaClient({ adapter })
}

type Client = ReturnType<typeof createClient>

// Dev keeps clients across hot reloads, one per generated PrismaClient class.
// After `prisma generate` the class changes, so a fresh client with the new
// schema is created instead of the old one being served until a restart.
// (The dev server can load this module in more than one server layer, which
// is why this is a map and old clients are never disconnected.)
const globalForPrisma = globalThis as unknown as {
  prismaClients: WeakMap<typeof PrismaClient, Client> | undefined
}

function devClient(): Client {
  const clients = (globalForPrisma.prismaClients ??= new WeakMap())
  let client = clients.get(PrismaClient)
  if (!client) {
    client = createClient()
    clients.set(PrismaClient, client)
  }
  return client
}

export const db = process.env.NODE_ENV === "production" ? createClient() : devClient()
