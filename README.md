# Warehouse Export Scanner

Aplikasi scanning barang gudang ekspor sebelum loading ke kontainer. Next.js 15 (App Router), TypeScript, Tailwind CSS, Prisma + PostgreSQL, Auth.js.

Fitur: login role Admin/Supervisor/Scanner, CRUD pengiriman (Admin), scan via scanner USB/Bluetooth/manual/kamera HP, anti double scan per shipment (modal merah + alarm), dashboard realtime (SSE), riwayat berfilter, export Excel/CSV.

## Deploy cepat ke Vercel (tanpa perintah lokal)
1. Upload project ke GitHub (bagian 4).
2. Buat database gratis di neon.tech. Salin dua alamat: `DATABASE_URL` (pooler) dan `DIRECT_URL` (tanpa `-pooler`).
3. Di Vercel: **Add New, Project**, pilih repository, buka **Environment Variables**, isi:
   `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`,
   `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (serta `SEED_SUPERVISOR_*` dan `SEED_SCANNER_*` jika perlu).
4. Klik **Deploy**. Saat build, tabel dibuat dan akun admin dibuat otomatis dari variabel di atas.
5. Buka alamat `.vercel.app`, lalu login.

## 1. Instalasi lokal
```bash
git clone <url-repo-anda> && cd warehouse-export-scanner
npm install
cp .env.example .env      # lalu isi AUTH_SECRET (openssl rand -base64 32)
```

## 2. Setup PostgreSQL
Pilih salah satu:
- **Docker:** `docker run --name wes-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=warehouse_scanner -p 5432:5432 -d postgres:16`
- **Install lokal:** buat database `CREATE DATABASE warehouse_scanner;`
- **Cloud (disarankan untuk Vercel):** buat database gratis di Neon, Supabase, atau Vercel Postgres, lalu salin connection string.

Isi `DATABASE_URL` dan `DIRECT_URL` di `.env`. Jika provider memakai pooler, `DATABASE_URL` = URL pooler, `DIRECT_URL` = URL koneksi langsung. Di lokal keduanya sama.

## 3. Menjalankan project
```bash
npx prisma migrate dev --name init   # membuat tabel + seed akun awal
npm run dev                          # http://localhost:3000
```
Akun seed (ganti password lewat `.env` sebelum seed, atau ubah di database):
| Role | Email | Password bawaan |
|---|---|---|
| Admin | admin@warehouse.local | Admin12345! |
| Supervisor | supervisor@warehouse.local | Supervisor12345! |
| Scanner | scanner@warehouse.local | Scanner12345! |

Folder `prisma/migrations` hasil perintah di atas **harus di-commit** agar Vercel dapat menjalankan `prisma migrate deploy`.

## 4. Upload ke GitHub
```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<user>/warehouse-export-scanner.git
git push -u origin main
```
File `.env` tidak ikut ter-upload (sudah di `.gitignore`).

## 5. Deploy ke Vercel
1. Vercel → **Add New → Project** → import repository GitHub.
2. Framework otomatis Next.js. `vercel.json` sudah memakai `npm run vercel-build` (generate Prisma client, migrasi, build).
3. Isi Environment Variables (bagian 6) sebelum klik **Deploy**.
4. Setelah deploy pertama, jalankan seed sekali dari komputer Anda dengan `DATABASE_URL` dan `DIRECT_URL` milik database production:
   `DATABASE_URL="..." DIRECT_URL="..." npx prisma db seed`
5. Login, lalu ganti password akun seed.

## 6. Environment variables
| Nama | Keterangan |
|---|---|
| `DATABASE_URL` | Connection string PostgreSQL (pooler boleh) |
| `DIRECT_URL` | Connection string langsung, dipakai untuk migrasi |
| `AUTH_SECRET` | Rahasia sesi, buat dengan `openssl rand -base64 32` |
| `AUTH_TRUST_HOST` | `true` |
| `SEED_*_PASSWORD` | Opsional, password akun awal saat seed |

## Catatan
- **Scanner USB/Bluetooth** bekerja sebagai keyboard: kolom barcode otomatis fokus, scanner mengirim Enter.
- **Kamera HP** memakai Barcode Detection API (Chrome Android; butuh HTTPS, Vercel sudah HTTPS).
- **Alarm** memakai Web Audio; browser memerlukan satu interaksi (tap/klik) di halaman sebelum suara diizinkan.
- **SSE**: koneksi disambung ulang otomatis tiap ±55 detik (batas fungsi serverless).
- **Rate limit** disimpan di memori per instance. Untuk beban besar ganti dengan Upstash Redis di `lib/ratelimit.ts`.
- **CSRF**: Server Actions memeriksa Origin, Auth.js memakai CSRF token pada login, cookie sesi `httpOnly` + `SameSite=Lax`.
- Menambah user baru saat ini lewat seed atau Prisma Studio (`npx prisma studio`); password harus di-hash bcrypt.
