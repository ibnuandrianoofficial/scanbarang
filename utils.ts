import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
const TZ = "Asia/Jakarta";
export const fmtDate = (d: Date | string) => new Date(d).toLocaleDateString("id-ID", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });
export const fmtTime = (d: Date | string) => new Date(d).toLocaleTimeString("id-ID", { timeZone: TZ, hour12: false });
export const fmtDateTime = (d: Date | string) => `${fmtDate(d)} ${fmtTime(d)}`;
export function startOfTodayWIB() {
  const w = new Date(Date.now() + 7 * 3600e3);
  w.setUTCHours(0, 0, 0, 0);
  return new Date(w.getTime() - 7 * 3600e3);
}
export const STATUS_LABEL: Record<string, string> = { OPEN: "Dibuka", LOADING: "Sedang loading", COMPLETED: "Selesai", CANCELLED: "Dibatalkan" };
