"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Camera, CameraOff } from "lucide-react";
import { scanBarcode } from "@/lib/actions";
import { Button, Card, Input, Select } from "@/components/ui";
import { fmtDateTime, fmtTime } from "@/lib/utils";
import type { ScanResult } from "@/types";

type Dup = Extract<ScanResult, { kind: "double" }>;
type Ship = { id: string; containerNumber: string; customerName: string; count: number };

export default function Scanner({ shipments, initialId }: { shipments: Ship[]; initialId: string }) {
  const [sid, setSid] = useState(shipments.some((s) => s.id === initialId) ? initialId : shipments[0].id);
  const [counts, setCounts] = useState<Record<string, number>>(Object.fromEntries(shipments.map((s) => [s.id, s.count])));
  const [value, setValue] = useState("");
  const [okCode, setOkCode] = useState<string | null>(null);
  const [dup, setDup] = useState<Dup | null>(null);
  const [err, setErr] = useState("");
  const [recent, setRecent] = useState<{ code: string; at: string }[]>([]);
  const [cam, setCam] = useState(false);
  const [, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const busy = useRef(false);
  const last = useRef({ v: "", t: 0 });

  const beep = useCallback((freq: number, dur: number) => {
    try {
      audio.current ??= new AudioContext();
      const c = audio.current, o = c.createOscillator(), g = c.createGain();
      o.type = "square"; o.frequency.value = freq; g.gain.value = 0.25;
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
    } catch {}
  }, []);

  const submit = useCallback((raw: string) => {
    const code = raw.trim();
    if (!code || busy.current) return;
    busy.current = true;
    setErr("");
    start(async () => {
      try {
        const r = await scanBarcode(sid, code);
        if (r.ok) {
          setCounts((c) => ({ ...c, [sid]: r.count }));
          setRecent((x) => [{ code: r.barcode, at: new Date().toISOString() }, ...x].slice(0, 8));
          setOkCode(r.barcode); beep(1400, 0.12);
          setTimeout(() => setOkCode(null), 1200);
          busy.current = false;
        } else if (r.kind === "double") {
          setDup(r); // busy tetap true sampai modal ditutup
        } else {
          setErr(r.message); busy.current = false;
        }
      } catch {
        setErr("Gagal menyimpan scan. Periksa koneksi lalu scan ulang."); busy.current = false;
      }
      inputRef.current?.focus();
    });
  }, [sid, beep]);

  useEffect(() => {
    if (!dup) return;
    beep(900, 0.3);
    const t = setInterval(() => beep(900, 0.3), 600);
    return () => clearInterval(t);
  }, [dup, beep]);

  const closeDup = () => { setDup(null); busy.current = false; setTimeout(() => inputRef.current?.focus(), 50); };

  useEffect(() => {
    if (!cam) return;
    let stream: MediaStream | undefined, timer: ReturnType<typeof setInterval> | undefined, cancelled = false;
    (async () => {
      const BD = (window as unknown as { BarcodeDetector?: new () => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
      if (!BD) { setErr("Browser ini belum mendukung Barcode API. Gunakan Chrome di Android, atau scanner/input manual."); setCam(false); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (cancelled || !videoRef.current) { stream.getTracks().forEach((t) => t.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const det = new BD();
        timer = setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const v = (await det.detect(videoRef.current))[0]?.rawValue;
            if (v && (v !== last.current.v || Date.now() - last.current.t > 2500)) { last.current = { v, t: Date.now() }; submit(v); }
          } catch {}
        }, 350);
      } catch { setErr("Kamera tidak dapat diakses. Izinkan akses kamera di browser."); setCam(false); }
    })();
    return () => { cancelled = true; if (timer) clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [cam, submit]);

  const cur = shipments.find((s) => s.id === sid)!;
  return (
    <>
      <Card className="space-y-4 p-4">
        <div>
          <label htmlFor="ship" className="mb-1 block text-xs font-medium text-slate-600">Kontainer</label>
          <Select id="ship" value={sid} onChange={(e) => { setSid(e.target.value); setTimeout(() => inputRef.current?.focus(), 0); }}>
            {shipments.map((s) => <option key={s.id} value={s.id}>{s.containerNumber} — {s.customerName}</option>)}
          </Select>
        </div>
        <div className="rounded-md bg-navy p-5 text-white">
          <div className="text-sm text-slate-300">Terscan di {cur.containerNumber}</div>
          <div className="text-6xl font-semibold tabular-nums">{counts[sid]}</div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); const v = value; setValue(""); submit(v); }} className="flex gap-2">
          <Input ref={inputRef as never} autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Arahkan scanner USB/Bluetooth, atau ketik barcode" autoComplete="off" autoCapitalize="off" aria-label="Barcode" className="h-12 font-mono text-base" />
          <Button type="submit" className="h-12">Simpan</Button>
        </form>
        <Button variant="outline" onClick={() => setCam((c) => !c)} className="w-full">
          {cam ? <><CameraOff size={16} />Matikan kamera</> : <><Camera size={16} />Scan dengan kamera HP</>}
        </Button>
        {cam && <video ref={videoRef} muted playsInline className="aspect-video w-full rounded-md bg-black object-cover" />}
        {err && <p role="alert" className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{err}</p>}
      </Card>
      {recent.length > 0 && (
        <Card className="divide-y divide-slate-100">
          {recent.map((r, i) => <div key={i} className="flex justify-between px-4 py-2 text-sm"><span className="font-mono">{r.code}</span><span className="tabular-nums text-slate-500">{fmtTime(r.at)}</span></div>)}
        </Card>
      )}
      {okCode && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-1/3 z-40 mx-4 rounded-lg bg-emerald-600 px-6 py-10 text-center text-white shadow-2xl">
          <div className="text-4xl font-bold sm:text-6xl">SCAN BERHASIL</div>
          <div className="mt-2 font-mono text-lg">{okCode}</div>
        </div>
      )}
      {dup && (
        <div role="alertdialog" aria-modal="true" aria-label="Double scan" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-red-700 p-6 text-center text-white">
          <div className="text-5xl font-extrabold sm:text-7xl">DOUBLE SCAN</div>
          <div className="font-mono text-2xl sm:text-4xl">Barcode: {dup.barcode}</div>
          <div className="text-xl sm:text-2xl">Sudah discan oleh: {dup.by}</div>
          <div className="text-xl sm:text-2xl">Waktu: {dup.at ? fmtDateTime(dup.at) : "-"}</div>
          <button onClick={closeDup} className="mt-6 rounded-md bg-white px-10 py-4 text-lg font-semibold text-red-700">Tutup, barang tidak disimpan</button>
        </div>
      )}
    </>
  );
}
