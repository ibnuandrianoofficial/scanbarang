import type { NextAuthConfig } from "next-auth";
export default {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const logged = !!auth?.user;
      if (request.nextUrl.pathname.startsWith("/login")) {
        return logged ? Response.redirect(new URL("/dashboard", request.nextUrl)) : true;
      }
      return logged;
    },
    jwt({ token, user }) {
      if (user) { token.id = user.id; token.role = user.role; }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as "ADMIN" | "SUPERVISOR" | "SCANNER";
      return session;
    },
  },
} satisfies NextAuthConfig;
