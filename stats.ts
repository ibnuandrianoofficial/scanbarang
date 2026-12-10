import { prisma } from "./prisma";
import { startOfTodayWIB } from "./utils";

export async function getSnapshot(userId: string, touch: boolean) {
  const today = startOfTodayWIB();
  if (touch) await prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date() } }).catch(() => {});
  const [scansToday, activeShipments, doubles, online, recent] = await Promise.all([
    prisma.scan.count({ where: { scannedAt: { gte: today } } }),
    prisma.shipment.count({ where: { status: { in: ["OPEN", "LOADING"] } } }),
    prisma.activityLog.count({ where: { action: "DOUBLE_SCAN", createdAt: { gte: today } } }),
    prisma.user.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 90_000) } } }),
    prisma.scan.findMany({
      take: 20,
      orderBy: { scannedAt: "desc" },
      include: { user: { select: { name: true } }, shipment: { select: { containerNumber: true } } },
    }),
  ]);
  return {
    scansToday, activeShipments, doubles, online,
    recent: recent.map((s) => ({ id: s.id, barcode: s.barcode, user: s.user.name, shipment: s.shipment.containerNumber, at: s.scannedAt.toISOString() })),
  };
}
export type Snapshot = Awaited<ReturnType<typeof getSnapshot>>;
