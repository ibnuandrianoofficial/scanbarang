import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Warehouse Export Scanner", description: "Scan barang gudang ekspor sebelum loading kontainer" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b2545" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
