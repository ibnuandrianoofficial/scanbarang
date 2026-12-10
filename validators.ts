import { z } from "zod";
export const loginSchema = z.object({ email: z.string().trim().email().max(120), password: z.string().min(6).max(128) });
export const shipmentSchema = z.object({
  containerNumber: z.string().trim().min(4, "Nomor kontainer minimal 4 karakter").max(20).transform((s) => s.toUpperCase()),
  customerName: z.string().trim().min(2, "Nama customer wajib diisi").max(120),
  destinationCountry: z.string().trim().min(2, "Negara tujuan wajib diisi").max(80),
  destinationPort: z.string().trim().min(2, "Pelabuhan tujuan wajib diisi").max(120),
  shipmentDate: z.coerce.date({ errorMap: () => ({ message: "Tanggal tidak valid" }) }),
});
export const statusSchema = z.object({ id: z.string().min(1), status: z.enum(["OPEN", "LOADING", "COMPLETED", "CANCELLED"]) });
export const scanSchema = z.object({ shipmentId: z.string().min(1), barcode: z.string().trim().min(1).max(128) });
