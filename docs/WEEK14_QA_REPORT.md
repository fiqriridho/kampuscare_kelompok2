# QA & Release Readiness Report — Week 14 (Sprint 12) · KampusCare

> **Versi Aplikasi:** `1.0.0` (`versionCode: 1`, `buildNumber: "1"`)  
> **Application ID / Bundle ID:** `com.kampuscare.kelompok2`  
> **Production API:** `https://kampuscarekelompok2-production.up.railway.app`  
> **Tanggal Audit Kode:** 2026-12-22  

---

## 1. Status Verifikasi Teknis (Otomatis & Statis)

| Item | Status | Keterangan |
|---|---|---|
| `frontend/app.json` (JSON valid, `KampusCare`, `versionCode`, `bundleIdentifier`) | ✅ Selesai | `name: "KampusCare"`, `version: "1.0.0"`, `android.versionCode: 1`, `ios.bundleIdentifier: "com.kampuscare.kelompok2"`, `ios.buildNumber: "1"` |
| `frontend/eas.json` (JSON valid, pemisahan env) | ✅ Selesai | `EXPO_PUBLIC_APP_ENV` terpisah di `development`, `preview`, `production`, + profil `production-aab` |
| Guard `__DEV__` kredensial demo (`LoginForm.js`, `useAuth.js`) | ✅ Selesai | Tidak tampil / tidak aktif di release build |
| Guard `__DEV__` logging (`utils/logger.js`) | ✅ Selesai | Seluruh 44 `console.*` di `frontend/src` sudah diarahkan ke `logger` (0 tersisa di luar `logger.js`) |
| Global `ErrorBoundary` (`App.js`) | ✅ Selesai | Menangkap crash render + tombol **Muat Ulang** tanpa stack trace di produksi |
| Sentralisasi HTTP Client (`useRooms.js`) | ✅ Selesai | Menggunakan `apiClient.get` (timeout 10s & centralized 401 handler) |
| Validasi response API (`useReports.js`) | ✅ Selesai | Validasi `Array.isArray(res?.data)` sebelum update state |
| Eliminasi mock fallback (`HomeScreen.js`, `useAuth.js`) | ✅ Selesai | `mockReports` & `INITIAL_REPORTS_HISTORY` tidak lagi dipakai sebagai fallback produksi |
| Hapus hardcode avatar URL (`HomeScreen.js`, `ProfileScreen.js`) | ✅ Selesai | Menggunakan avatar inisial netral saat `userProfile?.avatar` kosong |
| Hapus/sembunyikan UI debug (`HomeScreen.js`, `ProfileScreen.js`) | ✅ Selesai | `Lifecycle`, `AsyncStorage`, `Global State`, & `App Lifecycle Monitor` dibungkus `__DEV__` |
| Konsistensi dark mode | ✅ Selesai | `HomeScreen`, `ProfileScreen`, `ReportDetailScreen`, `ClassroomCard`, `ReportCard`, `ReportFilterTabs`, `BottomNavigation` memakai `colors.*` |
| Pembersihan file sisa | ✅ Selesai | `backup_before_migration_1794913699.sql` (0 byte) dihapus |
| Backend core syntax check | ✅ Pass | `node --check` lolos untuk seluruh file `.js` di `backend/` |
| `npm run lint` + `npx tsc --noEmit` (frontend) | ✅ Pass | ESLint (`eslint-config-expo`) 0 error; peringatan `react-hooks/set-state-in-effect` & `preserve-manual-memoization` dibiarkan sebagai warning (pola fetch-on-mount lama); `tsc` exit 0 |
| Bundle Android release bersih dari info debug | ✅ Pass | `expo export --platform android` → tidak ada `admin123`, `password123`, `App Lifecycle Monitor`, `krs.umm.ac.id` |
| Push notification remote | ⚠️ Dinonaktifkan | Backend belum punya `/api/push/token`, `projectId`/FCM belum ada. Hanya notifikasi lokal (`prepareLocalNotifications`) yang aktif |
| Peta Android (Google Maps) | ⚠️ Bergantung key | Tanpa `GOOGLE_MAPS_API_KEY` saat build, peta tidak dirender (koordinat & alamat tetap tampil); `app.config.js` menyetel `extra.googleMapsEnabled` |

---

## 2. Item Menunggu Konfigurasi Manual / Keputusan Tim

- [ ] **`extra.eas.projectId`** di `frontend/app.json` (otomatis terisi saat `npx eas-cli init` / link project).
- [ ] **`GOOGLE_MAPS_API_KEY`** (secret EAS: `npx eas-cli env:create --name GOOGLE_MAPS_API_KEY --visibility sensitive`) untuk environment `preview` & `production`; batasi key ke package `com.kampuscare.kelompok2` + SHA-1 keystore EAS.
- [ ] **Variabel Geofence Produksi** (`EXPO_PUBLIC_CAMPUS_LATITUDE`, `EXPO_PUBLIC_CAMPUS_LONGITUDE`, `EXPO_PUBLIC_CAMPUS_RADIUS_METERS`) di environment EAS `preview` & `production`. Tanpa nilai ini badge geofence tidak tampil.
- [ ] **Akun demo di database produksi**: ganti password `admin@kampuscare.ac.id` & `mahasiswa@kampuscare.ac.id` dan `avatar_url` `krs.umm.ac.id` sebelum APK dibagikan (seed `backend/db/schema_and_seed.sql` berpassword publik).
- [ ] **Push remote** (opsional): implementasikan `POST/DELETE /api/push/token` + tabel token + FCM bila dibutuhkan.

---

## 3. Matriks Pengujian Fisik (Release APK — Isi Saat Demo)

> Jalankan setelah `cd frontend && npx eas-cli build --platform android --profile production` selesai dan APK terpasang di perangkat fisik (bukan Expo Go).

| # | Skenario Uji | Perangkat / Ukuran Layar | Status | Bukti / Catatan |
|---|---|---|---|---|
| 01 | Registrasi & login akun valid | | ⬜ | |
| 02 | Navigasi tab (`Home`, `Camera`, `Tugas`, `Profile`, `ReportDetail`) | | ⬜ | |
| 03 | Kamera, galeri, GPS, & geofence radius kampus | | ⬜ | |
| 04 | Kirim laporan baru + notifikasi lokal | | ⬜ | |
| 05 | Admin ubah status (`menunggu` -> `diproses` -> `selesai`) + foto bukti | | ⬜ | |
| 06 | **Error & Recovery:** mode pesawat -> pesan ramah -> nyalakan jaringan -> **Coba Lagi** | | ⬜ | |
| 07 | Tampilan dark mode & light mode di HP kecil / besar / tablet | | ⬜ | |
| 08 | Logout & verifikasi sesi tercabut | | ⬜ | |
| 09 | Verifikasi tidak ada box kredensial demo & tidak ada info debug/lifecycle di APK release | | ⬜ | |

---

## 4. Command Build & Verifikasi Akhir

```bash
# 1. Validasi kode frontend
cd frontend
npm run lint
npx tsc --noEmit
npx expo-doctor

# 2. Build Android Production (APK untuk uji fisik)
npx eas-cli build --platform android --profile production

# 3. Build Android App Bundle (AAB untuk distribusi Google Play)
npx eas-cli build --platform android --profile production-aab
```
