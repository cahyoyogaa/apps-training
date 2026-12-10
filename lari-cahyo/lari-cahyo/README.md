# Lari Cahyo

Web app (PWA) untuk plan lari 12 minggu, data Strava/COROS, dan alarm latihan.
Tanpa build step: folder `public/` dilayani apa adanya oleh Vercel, folder `api/` jadi fungsi server.

```
public/            halaman, JS, ikon, service worker, manifest
  data.js          snapshot data per 10 Des 2026 (Strava + COROS)
  plan.js          plan 12 minggu (mulai 16 Nov 2026, tes 5K 7 Feb 2027)
  app.js           semua tampilan dan logika
api/strava/        login, callback, activities, disconnect (OAuth Strava)
lib/strava.js      helper token dan cookie
vercel.json        output = public, header cache
```

## 1. Deploy ke Vercel

1. Buat repo GitHub baru, lalu dari folder ini:
   ```
   git init
   git add .
   git commit -m "Lari Cahyo"
   git branch -M main
   git remote add origin https://github.com/USERNAME/lari-cahyo.git
   git push -u origin main
   ```
2. Buka vercel.com, login dengan GitHub, **Add New → Project**, pilih repo, **Deploy**.
   Framework tidak perlu diubah (sudah diatur di `vercel.json`).
3. Setelah selesai, Anda dapat alamat seperti `https://lari-cahyo.vercel.app`.

Alternatif lewat terminal: `npm i -g vercel`, lalu `vercel` (preview) dan `vercel --prod`.
Setiap `git push` ke `main` otomatis deploy ulang.

## 2. Hubungkan Strava (data langsung)

1. Buka https://www.strava.com/settings/api dan buat aplikasi.
   - **Authorization Callback Domain**: domain produksi Anda saja, tanpa `https://`, misalnya `lari-cahyo.vercel.app`.
2. Di Vercel: **Settings → Environment Variables**, tambahkan:
   - `STRAVA_CLIENT_ID`
   - `STRAVA_CLIENT_SECRET`
3. **Deployments → Redeploy** agar variabel terbaca.
4. Buka app → tab **Data** → **Hubungkan Strava**.

Catatan: login Strava hanya jalan di domain produksi yang sama dengan Callback Domain, bukan di URL preview.
Token disimpan di cookie httpOnly browser Anda, tidak di server atau database.
Aktivitas yang dimuat: 12 minggu terakhir. Kuota Strava: 100 permintaan per 15 menit, jauh di atas kebutuhan app ini.

## 3. Pasang di iPhone

Buka alamat Vercel di **Safari** → tombol Share → **Add to Home Screen**.
App akan terbuka layar penuh dan tetap bisa dibuka offline (data terakhir).

## 4. Alarm latihan

- **Paling andal**: tab Alarm → **Unduh jadwal (.ics)** → buka file di iPhone → **Tambahkan Semua**.
  Semua sesi sampai 7 Feb 2027 masuk Kalender lengkap dengan pengingat, bunyi walau app ditutup.
  Kalau jam atau pengingat diubah, unduh ulang dan hapus kalender "Plan Lari" yang lama.
- **Notifikasi di app**: muncul hanya saat app terbuka atau aktif di latar belakang. Di iPhone perlu app ada di Home Screen
  (iOS 16.4 ke atas). Alarm terjadwal yang bunyi sendiri saat app tertutup membutuhkan Web Push dari server, belum termasuk di sini.

## 5. Memperbarui data

- Aktivitas: otomatis dari Strava setelah dihubungkan.
- Data COROS (kesiapan, beban, prediksi) tidak punya API publik untuk app pribadi, jadi tetap dari snapshot di `public/data.js`.
  Perbarui isinya berkala (minta Claude menarik data terbaru dan mengganti file ini), lalu `git push`.
- Catatan coach di tab Hari ini dihitung otomatis dari rasio beban di `data.js`.

## 6. Privasi

`public/data.js` ikut terpublikasi, jadi siapa pun yang tahu alamat situs bisa melihat snapshot latihan Anda.
Kalau tidak mau, kosongkan isi `activities`, `readiness`, dan `load`, atau aktifkan proteksi password/login di Vercel
(Settings → Deployment Protection; fitur password butuh paket berbayar).
Repo GitHub yang private tidak menyembunyikan situsnya.

## 7. Jalankan lokal

- Hanya tampilan: `npx serve public` (fungsi Strava tidak aktif, app memakai snapshot).
- Dengan fungsi Strava: salin `.env.example` ke `.env.local`, isi, lalu `npx vercel dev`
  (callback domain Strava diisi `localhost`).
