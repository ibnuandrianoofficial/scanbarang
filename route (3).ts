import { auth } from "@/lib/auth";
import { getSnapshot } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });
  const uid = session.user.id;
  const enc = new TextEncoder();
  let timer: ReturnType<typeof setInterval>;
  let stop: ReturnType<typeof setTimeout>;
  const stream = new ReadableStream({
    async start(ctrl) {
      let closed = false;
      let tick = 0;
      const close = () => { if (closed) return; closed = true; clearInterval(timer); clearTimeout(stop); try { ctrl.close(); } catch {} };
      const push = async () => {
        if (closed) return;
        try { ctrl.enqueue(enc.encode(`data: ${JSON.stringify(await getSnapshot(uid, tick++ % 10 === 0))}\n\n`)); } catch { close(); }
      };
      req.signal.addEventListener("abort", close);
      await push();
      timer = setInterval(push, 3000);
      stop = setTimeout(close, 55_000); // klien EventSource otomatis menyambung ulang
    },
    cancel() { clearInterval(timer); clearTimeout(stop); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
}
