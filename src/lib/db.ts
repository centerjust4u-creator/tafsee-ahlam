import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL غير مضبوط.");
  // الاتصال عبر محوّل pg (بدون محرك Rust). لا نسجّل الاستعلامات أبدًا حتى لا يظهر نص أي رؤيا في السجلات.
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }), log: ["error"] });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
