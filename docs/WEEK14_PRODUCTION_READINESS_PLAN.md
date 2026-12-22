# Planning Production Readiness — Week 14 (Sprint 12) · KampusCare

> **Status audit:** **Belum selesai.**  
> **Ruang lingkup:** Audit menyeluruh terhadap repositori `kampuscare_kelompok2` (`frontend/` & `backend/`) mengacu pada checklist di `week14.html`.  
> **Catatan:** Dokumen ini adalah rencana kerja saja — belum ada perubahan kode yang dieksekusi.

---

## 1. Ringkasan Status per Aspek (`week14.html`)

| # | Aspek Week 14 | Status | Ringkasan Temuan |
|---|---|---|---|
| 01 | **Responsive UI & Final Polish** | Belum | Hanya `AuthScreen.js` yang memakai `useWindowDimensions`. Dark mode tidak konsisten di `HomeScreen`, `ProfileScreen`, `BottomNavigation`. Data/label dev (`Lifecycle`, `Global State`, `AsyncStorage`, `mockReports`) masih tampil di UI. |
| 02 | **Error Handling & Stability** | Parsial | `apiClient.js` sudah punya timeout 10s, `AbortController`, & event 401. Belum ada `ErrorBoundary`, `useRooms.js` & `useAuth.js` masih bypass `apiClient`, dan `HomeScreen.js` fallback ke `mockReports` saat kosong. |
| 03 | **Production Config & Environment** | Parsial | `eas.json` sudah punya profil `production` dengan HTTPS Railway API. Belum ada pemisahan `APP_ENV`/`DEBUG_MODE`, belum ada `EXPO_PUBLIC_CAMPUS_*` di `eas.json`, dan belum ada `extra.eas.projectId`. |
| 04 | **Security & Release Audit** | Belum | Kredensial demo (`mahasiswa@kampuscare.ac.id / password123`, `admin@kampuscare.ac.id / admin123`) & tombol quick-fill tampil tanpa guard `__DEV__`. Ada 44 `console.warn/error` tanpa logger/guard `__DEV__`. Avatar fallback hardcode URL foto mahasiswa tertentu. |
| 05 | **Expo EAS & Production Build** | Parsial | `eas.json` sudah ada profil `development`, `preview`, `production` (Android APK). Belum ada opsi AAB (`production-aab` / `submit`), belum ada config iOS production, belum ada bukti build APK berhasil dipasang & diuji. |
| 06 | **App Identity & Versioning** | Parsial | `android.package` (`com.kampuscare.kelompok2`), `version` (`1.0.0`), icon & splash screen sudah ada. Namun `name` masih `kampus-care` (belum `KampusCare`), belum ada `android.versionCode`, `ios.bundleIdentifier`, `ios.buildNumber`, dan `extra.eas.projectId`. |
| 07 | **Final Application Validation / QA** | Belum | Backend test (`backend/tests/run_tests.js`) & script integrasi (`frontend/scripts/test-integration.js`) sudah ada, tetapi endpoint `POST/DELETE /api/push/token` belum ada di backend. Belum ada dokumen bukti QA pada release build & perangkat fisik. |
| 08 | **Final Demo & Definition of Done** | Belum | Belum ada bukti build APK terpasang, skenario error/recovery terdokumentasi, atau catatan demo Release Candidate. |

---

## 2. Daftar Temuan Spesifik di Codebase

### A. Frontend (`frontend/`)
1. **Identitas & Konfigurasi (`frontend/app.json`)**
   - `expo.name` masih `"kampus-care"` -> ubah ke `"KampusCare"`.
   - Tidak ada `android.versionCode` (integer, mulai dari `1`).
   - Tidak ada `ios.bundleIdentifier` dan `ios.buildNumber`.
   - Tidak ada `extra.eas.projectId` -> menyebabkan push notification gagal mendaftar di `notificationService.js:75-81`.
   - `orientation` terkunci `"portrait"` -> pastikan keputusan orientasi konsisten dengan hasil uji UI.

2. **Build Profile & Environment (`frontend/eas.json`)**
   - Profil `preview` dan `production` belum mendefinisikan:
     - `EXPO_PUBLIC_APP_ENV` (`preview` / `production`)
     - `EXPO_PUBLIC_CAMPUS_LATITUDE`, `EXPO_PUBLIC_CAMPUS_LONGITUDE`, `EXPO_PUBLIC_CAMPUS_RADIUS_METERS` (diperlukan oleh `CameraScreen.js:31-33, 917`).
     - `EXPO_PUBLIC_EAS_PROJECT_ID` (atau isi di `app.json` -> `extra.eas.projectId`).
   - Profil `production` saat ini hanya `android.buildType: "apk"`; siapkan profil tambahan untuk `aab` (`app-bundle`) bila perlu jalur distribusi Google Play.

3. **Keamanan & Kebersihan Produksi**
   - `frontend/src/components/LoginForm.js:64-84` & `frontend/src/hooks/useAuth.js:545-554` -> Kredensial demo plaintext & tombol quick-fill tampil untuk semua build; bungkus dengan guard `__DEV__`.
   - `frontend/src/` memiliki **44 pemanggilan** `console.warn` / `console.error` tanpa guard `__DEV__` (termasuk log URL penuh di `apiClient.js:102, 111`).
   - `frontend/src/app/HomeScreen.js:84` & `frontend/src/app/ProfileScreen.js:171` -> Fallback avatar memakai URL eksternal spesifik (`https://krs.umm.ac.id/Poto/2024/202410370110167.JPG`). Ganti dengan avatar default/inisial atau aset lokal.
   - `frontend/src/constants/mockData.js` masih dipakai di `HomeScreen.js:39-41` dan `useAuth.js:10, 106` -> hapus fallback mock data di tampilan produksi dan tampilkan empty state yang jujur.

4. **Error Handling & Stabilitas**
   - Tidak ditemukan React `ErrorBoundary` (`componentDidCatch` / `getDerivedStateFromError`) di seluruh `frontend/`.
   - `frontend/src/hooks/useRooms.js:112` menggunakan `fetch()` langsung -> bypass timeout 10s & centralized 401 handler di `apiClient.js`.
   - `frontend/src/hooks/useAuth.js:158` (`GET /api/auth/me`) & `446` (`POST /api/auth/logout`) menggunakan `fetch()` langsung tanpa timeout.
   - `frontend/src/app/HomeScreen.js:22` menerima prop `isLoadingReports` tetapi tidak dipakai untuk menampilkan loading state pada bagian laporan teratas.
   - Validasi struktur JSON response di `useReports.js:68, 113` masih mengasumsikan `res?.data` selalu array tanpa `Array.isArray(res?.data)`.

5. **Responsive UI & Final Polish**
   - Hanya `AuthScreen.js:46` yang menggunakan `useWindowDimensions`. Layar lain (`HomeScreen`, `ReportsScreen`, `ProfileScreen`, `ReportDetailScreen`, `BottomNavigation`) belum menyesuaikan layout untuk layar besar/tablet atau lebar minimum ponsel kecil.
   - Warna dark mode tidak konsisten:
     - `HomeScreen.js`: `sectionTitle`, `roomLoadingContainer`, `roomEmptyContainer` masih hardcode warna terang.
     - `ProfileScreen.js`: `historyCard`, `sectionTitle`, `emptyHistoryCard` masih hardcode warna terang.
     - `BottomNavigation.js`: hardcode `#FFFFFF` & `position: 'absolute'`, perlu penyesuaian safe area/padding bawah & tema gelap.
   - Elemen debug/praktikum masih terlihat di UI produksi:
     - `HomeScreen.js:76-78`: `Tema: ... · Lifecycle: ACTIVE`.
     - `ProfileScreen.js:184-195, 240, 303`: label teknis `AsyncStorage`, `Global State`, `Expo SecureStore`.
     - `ProfileScreen.js:334-362`: kartu `App Lifecycle Monitor`.

### B. Backend (`backend/`) & Repositori Root
1. **Mismatch Endpoint Push Notification**
   - Frontend memanggil `API_ENDPOINTS.PUSH_TOKEN` (`/api/push/token`) di `frontend/src/services/notificationService.js:84, 111`.
   - `backend/server.js` **belum memiliki route `/api/push/token`** -> request registrasi/hapus push token akan return `404`.
2. **Kebersihan Repositori Root**
   - Terdapat file `backup_before_migration_1794913699.sql` berukuran `0 bytes`.

---

## 3. Rencana Eksekusi Bertahap (Planning)

### Fase 1 — Konfigurasi, App Identity & Security Cleanup (Prioritas Kritis)
- [ ] **1.1 App Identity (`frontend/app.json`)**
  - Ubah `expo.name` menjadi `"KampusCare"`.
  - Tambahkan `android.versionCode: 1`.
  - Tambahkan `ios.bundleIdentifier: "com.kampuscare.kelompok2"` dan `ios.buildNumber: "1"`.
  - Pastikan `extra.eas.projectId` terisi setelah project di-link via EAS CLI (jika menggunakan remote push).
  - Tinjau kembali permissions di plugin (`expo-camera`, `expo-image-picker`, `expo-location`, `expo-notifications`).
- [ ] **1.2 Environment & Build Profiles (`frontend/eas.json` & `.env.example`)**
  - Pisahkan konfigurasi `development`, `preview`, dan `production` secara eksplisit (`EXPO_PUBLIC_APP_ENV`).
  - Tambahkan variabel `EXPO_PUBLIC_CAMPUS_LATITUDE`, `EXPO_PUBLIC_CAMPUS_LONGITUDE`, `EXPO_PUBLIC_CAMPUS_RADIUS_METERS` pada profil `preview` & `production`.
  - Pertahankan `production` untuk APK testing internal dan tambahkan profil `production-aab` bila dibutuhkan untuk Google Play.
- [ ] **1.3 Security & Logging Guard**
  - Buat helper `frontend/src/utils/logger.js` yang hanya mencatat detail diagnostik saat `__DEV__` aktif (atau menyamarkan data sensitif/URL internal di production).
  - Ganti seluruh `console.warn` / `console.error` di `frontend/src/` agar melalui logger tersebut.
  - Bungkus kotak kredensial demo di `LoginForm.js` dan `handleFillDemoAccount` di `useAuth.js` dengan guard `__DEV__`.
  - Hapus fallback avatar hardcode URL (`krs.umm.ac.id/...`) di `HomeScreen.js` dan `ProfileScreen.js`, ganti dengan avatar inisial/ikon netral.
- [ ] **1.4 Cleanup Root**
  - Hapus file kosong `backup_before_migration_1794913699.sql` (setelah konfirmasi tidak diperlukan).

### Fase 2 — Stabilitas, Error Handling & Sinkronisasi API (Prioritas Kritis)
- [ ] **2.1 Tambah Global `ErrorBoundary`**
  - Buat `frontend/src/components/ErrorBoundary.js` dengan fallback UI ramah pengguna + tombol muat ulang/kembali ke layar awal tanpa menampilkan stack trace di produksi.
  - Bungkus `<AppContent />` di `frontend/App.js` dengan `<ErrorBoundary>`.
- [ ] **2.2 Sentralisasi HTTP Client**
  - Migrasikan `fetch()` di `frontend/src/hooks/useRooms.js` agar menggunakan `apiClient.get(...)` sehingga mendapatkan timeout 10s, penanganan error seragam, dan auto-logout 401.
  - Migrasikan `checkActiveSession` dan `logout` di `frontend/src/hooks/useAuth.js` agar menggunakan `apiClient` (dengan timeout & penanganan error aman).
- [ ] **2.3 Validasi Response & Eliminasi Mock Fallback**
  - Di `useReports.js`: pastikan `Array.isArray(res?.data)` sebelum memanggil `setReports(...)`; lempar pesan fallback ramah jika format response tidak valid.
  - Di `HomeScreen.js`: hapus fallback ke `mockReports` saat `reports.length === 0`; tampilkan loading state saat `isLoadingReports` true dan empty state yang jelas saat belum ada laporan.
  - Di `useAuth.js`: hapus penggunaan `INITIAL_REPORTS_HISTORY` sebagai state awal.
- [ ] **2.4 Sinkronisasi Push Notification**
  - Putuskan bersama tim salah satu opsi:
    - **Opsi A (Direkomendasikan bila demo butuh remote push):** Tambahkan route `POST /api/push/token` & `DELETE /api/push/token` di `backend/` + migration tabel push token.
    - **Opsi B (Cepat / scope minimal):** Nonaktifkan pemanggilan remote `/api/push/token` bila Sprint 12 hanya mendemonstrasikan notifikasi lokal (`scheduleReportSuccessNotification`).

### Fase 3 — Responsive UI & Final Visual Polish (Prioritas Tinggi)
- [ ] **3.1 Hapus/Sembunyikan Elemen Debug dari UI**
  - Sembunyikan teks `Tema · Lifecycle: ACTIVE` di `HomeScreen.js`.
  - Sembunyikan/rapikan label teknis (`AsyncStorage`, `Global State`, `Expo SecureStore`) dan kartu `App Lifecycle Monitor` di `ProfileScreen.js` (tampilkan hanya jika `__DEV__`).
- [ ] **3.2 Konsistensi Dark Mode & Design Token**
  - Terapkan `colors.*` dari `AppStateContext` secara penuh di `HomeScreen.js`, `ProfileScreen.js`, `ReportsScreen.js`, `ReportDetailScreen.js`, dan `BottomNavigation.js`.
- [ ] **3.3 Adaptivitas Layar (HP Kecil, HP Besar, Tablet)**
  - Tambahkan `maxWidth` container terpusat / grid adaptif berbasis `useWindowDimensions` pada layar utama (`HomeScreen`, `ReportsScreen`, `ProfileScreen`, `ReportDetailScreen`).
  - Uji padding bawah agar konten tidak tertutup `BottomNavigation` serta aman dari notch / navigation bar (`SafeAreaView` / `useSafeAreaInsets`).
- [ ] **3.4 Audit UI States Lengkap**
  - Pastikan setiap layar memiliki 4 state jelas: **Loading**, **Empty**, **Success**, dan **Error + Retry**.

### Fase 4 — Verifikasi Otomatis & Pre-Build Audit (Prioritas Tinggi)
- [ ] **4.1 Audit & Test Kode**
  - Jalankan `npm run lint` dan `npx tsc --noEmit` di `frontend/`.
  - Jalankan `npm test` di `backend/`.
  - Jalankan `npm run test:integration` di `frontend/` terhadap server backend aktif/staging.
  - Periksa `npx expo-doctor` untuk memastikan tidak ada konflik dependency Expo SDK 58.
- [ ] **4.2 Final Security Checklist**
  - Konfirmasi ulang tidak ada API secret/private key di bundle client (`EXPO_PUBLIC_*`).
  - Konfirmasi semua URL production memakai HTTPS.
  - Konfirmasi `DEBUG_MODE` / debug UI tidak aktif di release build.

### Fase 5 — Production Build, Device Testing & Demo Prep (Deliverable Akhir)
- [ ] **5.1 Build Production via EAS**
  - Jalankan:
    ```bash
    cd frontend
    npx eas-cli build --platform android --profile production
    ```
  - Simpan tautan/artefak `.apk` (dan `.aab` jika disyaratkan).
- [ ] **5.2 Pengujian di Perangkat Fisik (Bukan Expo Go)**
  - Install APK hasil build di minimal 2 ukuran layar berbeda (HP kecil & HP besar; tablet/emulator tablet bila tersedia).
  - Jalankan skenario QA berikut dan catat bukti (screenshot/video):
    1. Registrasi & login akun baru/valid.
    2. Navigasi semua tab (`Home`, `Camera`, `Reports`/`Tugas` untuk admin, `Profile`, `ReportDetail`).
    3. Pengambilan foto kamera, galeri, GPS & radius kampus.
    4. Upload laporan & verifikasi notifikasi.
    5. Admin ubah status (`menunggu` -> `diproses` -> `selesai`) + upload foto bukti.
    6. **Skenario Error & Recovery:** mode pesawat / mematikan jaringan -> pesan error ramah muncul -> aktifkan jaringan -> tekan **Coba Lagi** -> data pulih.
    7. Logout & verifikasi token tercabut / tidak bisa akses data sesi lama.
- [ ] **5.3 Dokumentasi Bukti QA & Demo**
  - Buat dokumen hasil uji (`docs/WEEK14_QA_REPORT.md`) berisi tabel hasil test, versi build (`version` + `versionCode`), perangkat uji, serta daftar bug (jika ada).
  - Siapkan alur demo Sprint 12 sesuai Slide 10 `week14.html` (run release APK, UI responsif, 1 skenario error & recovery, bukti validasi, penjelasan config/keamanan, presentasi artefak build).

---

## 4. Definition of Done (Checklist Akhir Sprint 12)

- [ ] UI final konsisten (termasuk dark mode) dan responsif di berbagai ukuran layar.
- [ ] Error handling (`ErrorBoundary`, timeout, API error, invalid response, retry) teruji.
- [ ] Production config & security audit selesai (tanpa kredensial demo & debug log di prod).
- [ ] Application ID, `version`, `versionCode`, `bundleIdentifier`, icon, dan splash screen terverifikasi.
- [ ] Mismatch `/api/push/token` terselesaikan (diimplementasikan atau dinonaktifkan).
- [ ] Production build (APK/AAB) berhasil dibuat melalui EAS.
- [ ] Build diinstal dan dijalankan langsung pada perangkat fisik.
- [ ] Bukti QA dan materi demo Release Candidate tersedia di `/docs`.
