"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { fmtTime } from "@/lib/utils";
import type { Snapshot } from "@/lib/stats";

export default function Live() {
  const [d, setD] = useState<Snapshot | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const es = new EventSource("/api/events");
    es.onopen = () => setLive(true);
    es.onmessage = (e) => setD(JSON.parse(e.data));
    es.onerror = () => setLive(false); // EventSource menyambung ulang otomatis
    return () => es.close();
  }, []);
  const stats = [
    ["Scan hari ini", d?.scansToday],
    ["Pengiriman aktif", d?.activeShipments],
    ["Double scan hari ini", d?.doubles],
    ["User online", d?.online],
  ] as const;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([l, v], i) => (
          <Card key={l} className={`p-4 ${i === 2 && v ? "border-red-300 bg-red-50" : ""}`}>
            <div className="text-sm text-slate-500">{l}</div>
            <div className="mt-1 text-3xl font-semibold tabular-nums text-navy">{v ?? "–"}</div>
          </Card>
        ))}
      </div>
      <Card>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="font-medium">Riwayat scan terbaru</h2>
          <span className={`flex items-center gap-2 text-xs ${live ? "text-emerald-700" : "text-slate-500"}`}>
            <span className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-slate-400"}`} />{live ? "Realtime" : "Menyambung…"}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-2">Barcode</th><th className="px-4 py-2">User</th><th className="px-4 py-2">Jam</th><th className="px-4 py-2">Shipment</th></tr></thead>
            <tbody>
              {d?.recent.map((r) => (
                <tr key={r.id} className="border-t border-slate-100"><td className="px-4 py-2 font-mono">{r.barcode}</td><td className="px-4 py-2">{r.user}</td><td className="px-4 py-2 tabular-nums">{fmtTime(r.at)}</td><td className="px-4 py-2">{r.shipment}</td></tr>
              ))}
              {d && d.recent.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Belum ada scan. Mulai dari menu Scan.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
