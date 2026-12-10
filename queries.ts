import type { Prisma } from "@prisma/client";
export function buildScanWhere(sp: Record<string, string | undefined>): Prisma.ScanWhereInput {
  const w: Prisma.ScanWhereInput = {};
  const range: Prisma.DateTimeFilter = {};
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) range.gte = new Date(`${sp.from}T00:00:00+07:00`);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) range.lte = new Date(`${sp.to}T23:59:59.999+07:00`);
  if (range.gte || range.lte) w.scannedAt = range;
  if (sp.user) w.userId = sp.user;
  if (sp.shipment) w.shipmentId = sp.shipment;
  if (sp.barcode) w.barcode = { contains: sp.barcode.trim(), mode: "insensitive" };
  return w;
}
