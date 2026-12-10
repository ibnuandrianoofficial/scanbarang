import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import authConfig from "./auth.config";
import { prisma } from "./prisma";
import { loginSchema } from "./validators";
import { rateLimit } from "./ratelimit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const p = loginSchema.safeParse(raw);
        if (!p.success) return null;
        const email = p.data.email.toLowerCase();
        if (!rateLimit(`login:${email}`, 8, 60_000)) return null;
        const u = await prisma.user.findUnique({ where: { email } });
        if (!u || !(await bcrypt.compare(p.data.password, u.password))) return null;
        await prisma.activityLog.create({ data: { userId: u.id, action: "LOGIN" } });
        return { id: u.id, name: u.name, email: u.email, role: u.role };
      },
    }),
  ],
});
