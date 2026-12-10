"use client";
import { Trash2 } from "lucide-react";
import { deleteShipment, setShipmentStatus } from "@/lib/actions";
import { STATUS_LABEL } from "@/lib/utils";

export function StatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <form action={setShipmentStatus}>
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} aria-label="Ubah status"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm">
        {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </form>
  );
}
export function DeleteButton({ id, name }: { id: string; name: string }) {
  return (
    <form action={deleteShipment}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label={`Hapus ${name}`} title="Hapus"
        onClick={(e) => { if (!confirm(`Hapus pengiriman ${name} beserta semua data scan-nya?`)) e.preventDefault(); }}
        className="grid h-9 w-9 place-items-center rounded-md text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
    </form>
  );
}
