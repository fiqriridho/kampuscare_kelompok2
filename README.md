# KampusCare

Aplikasi pelaporan kerusakan fasilitas kampus berbasis **Expo Router (React Native)** dan **Supabase**.

## Fitur Utama
- **Autentikasi & Role (`mahasiswa` / `admin`)** via Supabase Auth (`raw_app_meta_data.role`). Akun baru otomatis berstatus `mahasiswa`.
- **Laporan Fasilitas (Supabase Database & Storage):** kirim laporan dengan 3 foto bukti + dokumen opsional, pantau di **Lacak Pelaporan**, lihat riwayat & linimasa status di **Detail Laporan**.
- **Alur Admin:** akun `admin` dapat melihat seluruh laporan masuk (`Kelola Laporan Masuk`) dan memperbarui status (`diterima`, `diproses`, `selesai`, `ditolak`) beserta catatan.
- **Notifikasi Lokal, Terjadwal & Remote Push (`expo-notifications`):**
  - Notifikasi lokal **Laporan Terkirim** saat laporan berhasil dikirim (`src/app/laporan-kerusakan.tsx`).
  - Notifikasi status aktif (ID tetap anti-duplikat) di `src/app/lacak-pelaporan.tsx`.
  - Pengingat harian `08:00` (`DAILY`), uji lokal 5 detik (`TIME_INTERVAL`), pendaftaran Expo Push Token (disalin dengan `expo-clipboard` / `Share`), dan uji remote push (`exp.host`) di `/push`.
  - Remote push otomatis: **Laporan Baru Masuk** ke semua token `admin` dan **Status Laporan Diperbarui** ke pelapor (`src/services/pushNotificationService.ts`).
  - Listener 3 state (foreground, background tap, cold-start) & routing payload di `src/app/_layout.tsx`.

## Prasyarat & Setup

1. **Install dependency**
   ```bash
   npm install
   ```

2. **Environment variable (`.env`)**
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY>
   ```

3. **Migrasi Database Supabase**
   Jalankan file SQL di folder `supabase/migrations/` (urutan sesuai timestamp) melalui Supabase SQL Editor:
   - `20261206000000_facility_report_attachments.sql`
   - `20261206050000_report_status_tracking.sql`
   - `20261224000000_push_tokens.sql`
   - `20261224010000_push_tokens_role_and_rpc.sql`
   - `20261224020000_admin_reports_rls.sql`
   - `20261225000000_register_push_token.sql`
   - `20261225010000_report_coordinates.sql`
   - `20261225020000_tighten_report_insert_and_token_cleanup.sql`

   *(Jika tabel `public.facility_reports` belum ada sama sekali di project Supabase baru, jalankan script bootstrap terlebih dahulu.)*

4. **Menjadikan akun sebagai Admin**
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
   where email = '<email-admin>';
   ```
   Logout lalu login ulang di aplikasi agar JWT `app_metadata.role` ikut ter-refresh.

## Menjalankan & Verifikasi

```bash
npx expo start
npx tsc --noEmit
npx eslint src/
```

Untuk menguji pengiriman remote push dari terminal:
```bash
node scripts/send-test-push.mjs "ExponentPushToken[...]" "Judul" "Pesan" "/lacak-pelaporan"
```

## Build APK Android (EAS Build)

Konfigurasi build ada di `eas.json` (`development`, `preview` APK, `production` app-bundle) dan `app.json` (`android.package`, `googleServicesFile`, `extra.eas.projectId`, `POST_NOTIFICATIONS`).

```bash
npx eas-cli login
npx eas-cli credentials
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_URL --value "<URL_SUPABASE>" --environment preview
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "<KEY_SUPABASE>" --environment preview
npx eas-cli build --platform android --profile preview
```

> Catatan: pada Android SDK Expo terbaru, **remote push / `getExpoPushTokenAsync`** wajib diuji menggunakan **development build** atau **APK preview**, bukan Expo Go.
