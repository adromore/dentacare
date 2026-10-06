import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    // Keep the pool small: serverless functions + Supabase pooler.
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export type Db = Pick<
  PrismaClient,
  | "appointment"
  | "client"
  | "consultation"
  | "doctor"
  | "doctorSchedule"
  | "doctorTimeOff"
  | "service"
  | "settings"
  | "$queryRaw"
>;
