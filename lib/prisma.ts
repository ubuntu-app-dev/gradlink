import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * One Prisma client for the whole app. It connects through Supabase's pooled URL (DATABASE_URL), which suits serverless
 * hosting. The global keeps a single client alive across Next.js hot reloads in development (and across requests on a
 * warm serverless instance).
 *
 * The client is created on first USE, not on import: `next build` imports every page while collecting page data, and
 * the build must not need database credentials. A missing DATABASE_URL is reported when a query is actually made.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error("DATABASE_URL is not set. Add it to .env locally, or to the project's environment variables on Vercel.");
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  globalForPrisma.prisma = client;
  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
