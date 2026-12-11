# Lari Cahyo (Next.js)

Plan lari 12 minggu (16 Nov 2026 – 7 Feb 2027), data Strava dan COROS, dan alarm latihan. Web app (PWA) berbasis Next.js App Router.

## Deploy ke Vercel

1. Di repo GitHub, **hapus folder lama `lari-cahyo`**, lalu upload **isi** zip ini ke **root repo** (`package.json`, `app/`, `components/`, `lib/`, `public/` harus berada langsung di root, bukan di dalam folder).
2. Vercel > Project > Settings > Build and Deployment: Framework Preset = **Next.js**, kosongkan Build/Output/Install Command, Node.js 22.x.
3. Vercel > Settings > Environment Variables (Production), lalu Redeploy:
   - `STRAVA_CLIENT_ID`
   - `STRAVA_CLIENT_SECRET`
   - `APP_URL` (opsional), mis. `https://apps-training.vercel.app`
4. Di strava.com/settings/api isi **Authorization Callback Domain** = `apps-training.vercel.app` (tanpa https://).

## Pasang di iPhone

Buka URL Vercel di Safari > Bagikan > Tambah ke Layar Utama.

## Alarm

- Paling andal: tab Alarm > **Unduh jadwal (.ics)**, buka di iPhone, pilih Tambahkan Semua. Pengingat dijalankan oleh Kalender.
- Notifikasi di app hanya muncul saat app terbuka. Alarm latar belakang (Web Push) belum dibuat.

## Data

- Strava: langsung lewat OAuth. Token disimpan di cookie httpOnly browser Anda, bukan di server.
- COROS: tidak punya API publik untuk app pribadi, jadi memakai snapshot di `lib/data.js` (per 10 Des 2026). Perbarui file itu untuk data baru.
- Catatan privasi: isi `lib/data.js` ikut masuk ke bundle JS yang publik. Jangan isi data yang tidak ingin dilihat orang lain.

## Lokal

```
npm install
npm run dev
```
Salin `.env.example` ke `.env.local` dan isi nilainya.
