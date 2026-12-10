import Link from "next/link";
import { Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saveShipment } from "@/lib/actions";
import { Badge, Button, Card, Input, Label } from "@/components/ui";
import { DeleteButton, StatusSelect } from "@/components/ShipmentControls";
import { fmtDate, STATUS_LABEL } from "@/lib/utils";

export default async function Shipments({ searchParams }: { searchParams: Promise<{ edit?: string; error?: string }> }) {
  const user = await requireUser();
  const { edit, error } = await searchParams;
  const admin = user.role === "ADMIN";
  const list = await prisma.shipment.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { scans: true } } } });
  const cur = admin && edit ? list.find((s) => s.id === edit) : undefined;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Pengiriman</h1>
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {admin && (
        <Card className="p-4">
          <h2 className="mb-3 font-medium">{cur ? `Edit ${cur.containerNumber}` : "Pengiriman baru"}</h2>
          <form key={cur?.id ?? "new"} action={saveShipment} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cur && <input type="hidden" name="id" value={cur.id} />}
            <div><Label htmlFor="containerNumber">Nomor kontainer</Label><Input id="containerNumber" name="containerNumber" required defaultValue={cur?.containerNumber} /></div>
            <div><Label htmlFor="customerName">Nama customer</Label><Input id="customerName" name="customerName" required defaultValue={cur?.customerName} /></div>
            <div><Label htmlFor="destinationCountry">Negara tujuan</Label><Input id="destinationCountry" name="destinationCountry" required defaultValue={cur?.destinationCountry} /></div>
            <div><Label htmlFor="destinationPort">Pelabuhan tujuan</Label><Input id="destinationPort" name="destinationPort" required defaultValue={cur?.destinationPort} /></div>
            <div><Label htmlFor="shipmentDate">Tanggal pengiriman</Label><Input id="shipmentDate" name="shipmentDate" type="date" required defaultValue={cur?.shipmentDate.toISOString().slice(0, 10)} /></div>
            <div className="flex items-end gap-2">
              <Button type="submit">{cur ? "Simpan perubahan" : "Buat pengiriman"}</Button>
              {cur && <Link href="/shipments" className="inline-flex h-10 items-center rounded-md px-4 text-sm hover:bg-slate-200">Batal</Link>}
            </div>
          </form>
        </Card>
      )}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr>
            <th className="px-4 py-2">Kontainer</th><th className="px-4 py-2">Customer</th><th className="px-4 py-2">Tujuan</th><th className="px-4 py-2">Tanggal</th><th className="px-4 py-2">Scan</th><th className="px-4 py-2">Status</th><th className="px-4 py-2" />
          </tr></thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-4 py-2 font-mono font-medium">{s.containerNumber}</td>
                <td className="px-4 py-2">{s.customerName}</td>
                <td className="px-4 py-2">{s.destinationPort}, {s.destinationCountry}</td>
                <td className="whitespace-nowrap px-4 py-2">{fmtDate(s.shipmentDate)}</td>
                <td className="px-4 py-2 tabular-nums">{s._count.scans}</td>
                <td className="px-4 py-2">{admin ? <StatusSelect id={s.id} status={s.status} /> : <Badge>{STATUS_LABEL[s.status]}</Badge>}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-1">
                    {["OPEN", "LOADING"].includes(s.status) && <Link href={`/scan?shipment=${s.id}`} className="rounded-md px-3 py-1.5 text-sm font-medium text-navy-600 hover:bg-slate-100">Scan</Link>}
                    {admin && <><Link href={`/shipments?edit=${s.id}`} aria-label={`Edit ${s.containerNumber}`} className="grid h-9 w-9 place-items-center rounded-md hover:bg-slate-100"><Pencil size={16} /></Link><DeleteButton id={s.id} name={s.containerNumber} /></>}
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">{admin ? "Belum ada pengiriman. Buat yang pertama di atas." : "Belum ada pengiriman. Minta admin membuatnya."}</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
