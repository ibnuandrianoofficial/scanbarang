import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import Scanner from "./Scanner";

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ shipment?: string }> }) {
  await requireUser();
  const { shipment } = await searchParams;
  const list = await prisma.shipment.findMany({
    where: { status: { in: ["OPEN", "LOADING"] } },
    orderBy: { shipmentDate: "asc" },
    include: { _count: { select: { scans: true } } },
  });
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold text-navy">Scan barang</h1>
      {list.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white p-6 text-slate-600">Tidak ada pengiriman aktif. Minta admin membuat pengiriman atau mengubah statusnya menjadi Dibuka.</p>
      ) : (
        <Scanner initialId={shipment ?? ""} shipments={list.map((s) => ({ id: s.id, containerNumber: s.containerNumber, customerName: s.customerName, count: s._count.scans }))} />
      )}
    </div>
  );
}
