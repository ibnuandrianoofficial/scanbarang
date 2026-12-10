import { redirect } from "next/navigation";
import { auth } from "./auth";
type Role = "ADMIN" | "SUPERVISOR" | "SCANNER";
export async function requireUser(roles?: Role[]) {
  const s = await auth();
  if (!s?.user) redirect("/login");
  if (roles && !roles.includes(s.user.role)) redirect("/dashboard");
  return s.user;
}
