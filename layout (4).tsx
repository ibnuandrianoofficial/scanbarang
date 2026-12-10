import Link from "next/link";
import { LayoutDashboard, ScanBarcode, Container, History, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const ROLE: Record<string, string> = { ADMIN: "Admin", SUPERVISOR: "Supervisor", SCANNER: "Scanner" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/scan", label: "Scan", icon: ScanBarcode },
    { href: "/shipments", label: "Pengiriman", icon: Container },
    ...(user.role !== "SCANNER" ? [{ href: "/history", label: "Riwayat", icon: History }] : []),
  ];
  async function out() { "use server"; await signOut({ redirectTo: "/login" }); }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="bg-navy text-slate-200 md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-center justify-between px-4 py-3 md:block md:px-5 md:py-6">
          <div className="font-semibold text-white">Export Scanner</div>
          <div className="text-xs text-slate-400 md:mt-1">{user.name} · {ROLE[user.role]}</div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-1 md:flex-col md:pb-0">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-navy-700"><Icon size={16} />{label}</Link>
          ))}
        </nav>
        <form action={out} className="hidden p-3 md:block">
          <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-navy-700"><LogOut size={16} />Keluar</button>
        </form>
        <form action={out} className="absolute right-3 top-3 md:hidden">
          <button aria-label="Keluar" className="rounded-md p-2 hover:bg-navy-700"><LogOut size={18} /></button>
        </form>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
