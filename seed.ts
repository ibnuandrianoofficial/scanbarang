import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
const env = process.env;
async function main() {
  const users = [
    { name: env.SEED_ADMIN_NAME || "Administrator", email: env.SEED_ADMIN_EMAIL || "admin@warehouse.local", role: "ADMIN" as const, pw: env.SEED_ADMIN_PASSWORD, def: "Admin12345!" },
    { name: "Supervisor Gudang", email: env.SEED_SUPERVISOR_EMAIL || "supervisor@warehouse.local", role: "SUPERVISOR" as const, pw: env.SEED_SUPERVISOR_PASSWORD, def: "Supervisor12345!" },
    { name: "Petugas Scan", email: env.SEED_SCANNER_EMAIL || "scanner@warehouse.local", role: "SCANNER" as const, pw: env.SEED_SCANNER_PASSWORD, def: "Scanner12345!" },
  ];
  for (const u of users) {
    // Di Vercel, akun hanya dibuat jika password diisi lewat Environment Variables (tidak ada password bawaan di production).
    if (!u.pw && env.VERCEL) { console.log(`Lewati ${u.email}: SEED password belum diisi`); continue; }
    await prisma.user.upsert({
      where: { email: u.email.toLowerCase() },
      update: {},
      create: { name: u.name, email: u.email.toLowerCase(), role: u.role, password: await bcrypt.hash(u.pw || u.def, 12) },
    });
    console.log(`Akun siap: ${u.email}`);
  }
}
main().finally(() => prisma.$disconnect());
