import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { buildScanWhere } from "@/lib/queries";
import { Button, Card, Input, Label, Select } from "@/components/ui";
import { fmtDate, fmtTime } from "@/lib/utils";

export default async function History({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser(["ADMIN", "SUPERVISOR"]);
  const sp = await searchParams;
  const [users, ships, rows] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.shipment.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, containerNumber: true } }),
    prisma.scan.findMany({ where: buildScanWhere(sp), orderBy: { scannedAt: "desc" }, take: 300, include: { user: { select: { name: true } }, shipment: { select: { containerNumber: true } } } }),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  const dl = (f: string) => `/api/export?format=${f}${qs ? `&${qs}` : ""}`;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Riwayat scan</h1>
      <Card className="p-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div><Label htmlFor="from">Dari tanggal</Label><Input id="from" name="from" type="date" defaultValue={sp.from} /></div>
          <div><Label htmlFor="to">Sampai tanggal</Label><Input id="to" name="to" type="date" defaultValue={sp.to} /></div>
          <div><Label htmlFor="user">User</Label><Select id="user" name="user" defaultValue={sp.user ?? ""}><option value="">Semua</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></div>
          <div><Label htmlFor="shipment">Shipment</Label><Select id="shipment" name="shipment" defaultValue={sp.shipment ?? ""}><option value="">Semua</option>{ships.map((s) => <option key={s.id} value={s.id}>{s.containerNumber}</option>)}</Select></div>
          <div><Label htmlFor="barcode">Barcode</Label><Input id="barcode" name="barcode" defaultValue={sp.barcode} placeholder="Cari barcode" /></div>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5">
            <Button type="submit">Terapkan filter</Button>
            <a href="/history" className="inline-flex h-10 items-center rounded-md px-4 text-sm hover:bg-slate-200">Reset</a>
            <span className="flex-1" />
            <a href={dl("xlsx")} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm hover:bg-slate-50"><Download size={16} />Excel</a>
            <a href={dl("csv")} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm hover:bg-slate-50"><Download size={16} />CSV</a>
          </div>
        </form>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-2">Barcode</th><th className="px-4 py-2">User</th><th className="px-4 py-2">Tanggal</th><th className="px-4 py-2">Jam</th><th className="px-4 py-2">Shipment</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id} className="border-t border-slate-100"><td className="px-4 py-2 font-mono">{r.barcode}</td><td className="px-4 py-2">{r.user.name}</td><td className="whitespace-nowrap px-4 py-2">{fmtDate(r.scannedAt)}</td><td className="px-4 py-2 tabular-nums">{fmtTime(r.scannedAt)}</td><td className="px-4 py-2">{r.shipment.containerNumber}</td></tr>)}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Tidak ada scan yang cocok dengan filter.</td></tr>}
          </tbody>
        </table>
        {rows.length === 300 && <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Menampilkan 300 scan terbaru. Export memuat semua hasil filter.</p>}
      </Card>
    </div>
  );
}
