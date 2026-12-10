import { DefaultSession } from "next-auth";
type R = "ADMIN" | "SUPERVISOR" | "SCANNER";
declare module "next-auth" {
  interface Session { user: { id: string; role: R } & DefaultSession["user"] }
  interface User { role?: R }
}
