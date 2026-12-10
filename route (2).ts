import * as XLSX from "xlsx";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildScanWhere } from "@/lib/queries";
import { rateLimit } from "@/lib/ratelimit";
import { fmtDate, fmtTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v); // cegah formula injection

export async function GET(req: Request) {
  const s = await auth();
  if (!s?.user) return new Response("Unauthorized", { status: 401 });
  if (s.user.role === "SCANNER") return new Response("Forbidden", { status: 403 });
  if (!rateLimit(`export:${s.user.id}`, 10, 60_000)) return new Response("Too many requests", { status: 429 });
  const q = Object.fromEntries(new URL(req.url).searchParams) as Record<string, string>;
  const scans = await prisma.scan.findMany({
    where: buildScanWhere(q), orderBy: { scannedAt: "desc" }, take: 100_000,
    include: { user: { select: { name: true } }, shipment: { select: { containerNumber: true } } },
  });
  const rows = scans.map((r) => ({ Barcode: safe(r.barcode), User: safe(r.user.name), Tanggal: fmtDate(r.scannedAt), Jam: fmtTime(r.scannedAt), Shipment: safe(r.shipment.containerNumber) }));
  await prisma.activityLog.create({ data: { userId: s.user.id, action: "EXPORT", detail: `${q.format ?? "csv"} ${rows.length} baris` } });
  const stamp = new Date().toISOString().slice(0, 10);
  const ws = XLSX.utils.json_to_sheet(rows, { header: ["Barcode", "User", "Tanggal", "Jam", "Shipment"] });
  if (q.format === "xlsx") {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Scan");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new Response(buf as unknown as BodyInit, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="scan-${stamp}.xlsx"` } });
  }
  return new Response("\uFEFF" + XLSX.utils.sheet_to_csv(ws), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="scan-${stamp}.csv"` } });
}
