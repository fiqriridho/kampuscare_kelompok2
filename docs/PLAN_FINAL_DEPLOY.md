# Plan Merapikan KampusCare Siap Deploy Tahap Akhir

Branch target: `praktikum`

---

## Fase 1 — Bersihkan Repo & Satukan Fitur Notifikasi
- [x] Hapus duplikasi file codelab hasil merge `45cbfb2`:
  - `src/lib/notificationService.ts`
  - `src/app/local.tsx`
- [x] Pastikan hanya ada **1 `Notifications.setNotificationHandler`** (di `src/services/localNotificationService.ts`).
- [x] Satukan menu di `src/app/(tabs)/profil.tsx` menjadi 1 menu: **Notifikasi & Push** (`/push`).
- [x] Hapus `<Stack.Screen name="local" ... />` dari `src/app/_layout.tsx`.
- [x] Pastikan `.env` & `.env*.local` ada di `.gitignore` (sudah terverifikasi di baris 34–35).
- [ ] Cek manual & bersihkan folder untracked `Microsoft/` serta sisa folder lama `backend/` & `frontend/` bila sudah tidak dipakai.
- [x] `expo-clipboard` sudah dipakai di `src/app/push.tsx` untuk tombol **Salin Token**.

---

## Fase 2 — Tutup Gap Terbesar: Data Laporan & Role Admin
> Selesai di sisi kode: seluruh layar laporan sekarang tersambung ke `reportService.ts` (Supabase), dan Admin dapat melihat semua laporan serta memperbarui status yang otomatis mengirim notifikasi ke pelapor.

- [x] Sambungkan `laporan-kerusakan.tsx`, `lacak-pelaporan.tsx`, `riwayat-pelaporan.tsx`, dan `detail-laporan.tsx` ke `reportService.ts` (Supabase).
- [x] Aktifkan alur UI nyata berdasarkan `role` dari `AuthContext.tsx` (`auth.users.raw_app_meta_data ->> 'role'`):
  - `role === 'admin'`: lihat semua laporan masuk + panel **Kelola Status (Admin)** (`diterima` -> `diproses` -> `selesai` / `ditolak`).
  - Saat Admin mengubah status -> otomatis panggil `notifyReporterOfStatusChange(report, newStatus)`.
  - `role === 'mahasiswa'`: hanya lihat laporan miliknya sendiri.

---

## Fase 3 — Rapikan Database & Keamanan Supabase
- [ ] Pastikan seluruh migrasi di `supabase/migrations/` sudah dijalankan di Supabase SQL Editor:
  - `20261206000000_facility_report_attachments.sql`
  - `20261206050000_report_status_tracking.sql`
  - `20261224000000_push_tokens.sql`
  - `20261224010000_push_tokens_role_and_rpc.sql`
- [ ] Pastikan **RLS** aktif di semua tabel (`facility_reports`, `report_status_history`, `push_tokens`).
- [ ] Opsional production: pindahkan pengiriman `POST https://exp.host/--/api/v2/push/send` dari client ke **Supabase Edge Function** agar token admin tidak terbaca oleh client mahasiswa.
- [ ] Tetapkan akun admin hanya via `auth.users.raw_app_meta_data` (bukan `user_metadata`).

---

## Fase 4 — Konfigurasi Build Android (`app.json` & `eas.json`)
- [x] Buat `eas.json` di root dengan profile:
  - `development` (`developmentClient: true`, `android.buildType: "apk"`)
  - `preview` (`distribution: "internal"`, `android.buildType: "apk"`)
  - `production` (`autoIncrement: true`, `android.buildType: "app-bundle"`)
- [x] Audit `app.json` (`name: "KampusCare"`, `version: "1.0.0"`, `android.versionCode: 1`, `android.package`, `googleServicesFile`, `permissions`, `extra.eas.projectId`, `owner`).
- [ ] Pastikan kredensial **FCM v1 Service Account** sudah ter-upload di Expo Dashboard (`npx eas-cli credentials`).
- [ ] Daftarkan `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di **EAS Environment Variables / Secrets**.

---

## Fase 5 — Verifikasi Teknis & Uji End-to-End (2 Perangkat/Akun)
- [ ] Static check: `npx eslint .`, `npx tsc --noEmit`, dan `npx expo-doctor`.
- [ ] Build APK: `eas build --platform android --profile preview`.
- [ ] Uji di HP fisik:
  - Register akun baru -> otomatis `mahasiswa` di badge Profil & `app_metadata`.
  - Login Admin & Mahasiswa -> kedua token masuk ke `public.push_tokens`.
  - Mahasiswa kirim laporan -> pelapor dapat notif lokal `"Laporan Terkirim"` & Admin dapat remote push `"Laporan Baru Masuk"`.
  - Admin ubah status -> Mahasiswa dapat remote push `"Status Laporan Diperbarui"`.
  - Tap notifikasi di 3 state (Foreground, Background, Cold-start) -> langsung membuka `/detail-laporan?id=<id>`.

---

## Fase 6 — Commit Bersih & Dokumentasi
- [ ] Rapikan `README.md` (prasyarat, env var, cara run migrasi SQL, cara build APK, daftar fitur).
- [ ] Commit bertahap per fase ke branch `praktikum` (tanpa `.env` atau folder sampah), lalu `git push origin praktikum`.
