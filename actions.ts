"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { rateLimit } from "./ratelimit";
import { scanSchema, shipmentSchema, statusSchema } from "./validators";
import type { ScanResult } from "@/types";

type Role = "ADMIN" | "SUPERVISOR" | "SCANNER";
async function guard(roles?: Role[]) {
  const s = await auth();
  if (!s?.user) throw new Error("Unauthorized");
  if (roles && !roles.includes(s.user.role)) throw new Error("Forbidden");
  return s.user;
}
const log = (userId: string, action: string, detail?: string) => prisma.activityLog.create({ data: { userId, action, detail } });
const fail = (m: string): never => redirect(`/shipments?error=${encodeURIComponent(m)}`);

export async function saveShipment(fd: FormData) {
  const u = await guard(["ADMIN"]);
  const id = String(fd.get("id") || "");
  const p = shipmentSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  try {
    if (id) await prisma.shipment.update({ where: { id }, data: p.data });
    else await prisma.shipment.create({ data: p.data });
    await log(u.id, id ? "SHIPMENT_UPDATE" : "SHIPMENT_CREATE", p.data.containerNumber);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("Nomor kontainer sudah terdaftar");
    throw e;
  }
  revalidatePath("/shipments");
  redirect("/shipments");
}

export async function setShipmentStatus(fd: FormData) {
  const u = await guard(["ADMIN"]);
  const p = statusSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return;
  const s = await prisma.shipment.update({ where: { id: p.data.id }, data: { status: p.data.status } });
  await log(u.id, "SHIPMENT_STATUS", `${s.containerNumber} -> ${s.status}`);
  revalidatePath("/shipments");
}

export async function deleteShipment(fd: FormData) {
  const u = await guard(["ADMIN"]);
  const id = String(fd.get("id") || "");
  if (!id) return;
  const s = await prisma.shipment.delete({ where: { id } });
  await log(u.id, "SHIPMENT_DELETE", s.containerNumber);
  revalidatePath("/shipments");
}

export async function scanBarcode(shipmentId: string, barcode: string): Promise<ScanResult> {
  const u = await guard();
  if (!rateLimit(`scan:${u.id}`, 120, 60_000)) return { ok: false, kind: "error", message: "Terlalu banyak scan. Tunggu sebentar." };
  const p = scanSchema.safeParse({ shipmentId, barcode });
  if (!p.success) return { ok: false, kind: "error", message: "Barcode atau shipment tidak valid" };
  const sh = await prisma.shipment.findUnique({ where: { id: p.data.shipmentId } });
  if (!sh || !["OPEN", "LOADING"].includes(sh.status)) return { ok: false, kind: "error", message: "Pengiriman tidak aktif" };
  try {
    await prisma.scan.create({ data: { barcode: p.data.barcode, shipmentId: sh.id, userId: u.id } });
    await prisma.user.update({ where: { id: u.id }, data: { lastSeenAt: new Date() } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const first = await prisma.scan.findUnique({
        where: { shipmentId_barcode: { shipmentId: sh.id, barcode: p.data.barcode } },
        include: { user: { select: { name: true } } },
      });
      await log(u.id, "DOUBLE_SCAN", `${p.data.barcode} @ ${sh.containerNumber}`);
      return { ok: false, kind: "double", barcode: p.data.barcode, by: first?.user.name ?? "-", at: first?.scannedAt.toISOString() ?? "" };
    }
    throw e;
  }
  const count = await prisma.scan.count({ where: { shipmentId: sh.id } });
  return { ok: true, barcode: p.data.barcode, count };
}
