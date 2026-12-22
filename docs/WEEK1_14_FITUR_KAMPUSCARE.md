# Daftar Fitur Wajib KampusCare (Hasil Analisis Week 1–14)

Sumber: `D:\01_Akademik\Semester_5\Mobile\week1.pptx`–`week11.pptx` (via OCR seluruh slide) dan `week12.html`–`week14.html`.

> **Catatan file:** Tidak ada file bernama `week8.*`. File `week9.pptx` berisi materi berjudul **Week 8 — Multi-Threading & Komputasi Asinkron**.

---

## Ringkasan Fitur per Minggu

### Week 1 — Course Orientation & Project Kickoff (`week1.pptx`)
- **Product Canvas** -> definisi pengguna, masalah nyata, solusi, nama aplikasi, fitur minimum (MVP).
- **GitHub Repository** -> branch, commit, pull request, kolaborasi tim, dan dokumentasi.

### Week 2 — Sprint 01: Mobile Interface (`week2.pptx`)
- **UI Mobile Utama (React Native + Expo)** -> minimal punya header, judul, informasi utama, gambar/visual, tombol/action, content section, navigasi.
- **Responsive & Adaptive Layout** -> Flexbox, nyaman di layar kecil (~4"), normal (~6"), besar/tablet (~8"+), portrait & landscape; tidak ada teks terpotong/keluar layar.
- **Inclusive Design & Accessibility** -> teks terbaca, contrast ratio memadai, touch target nyaman, `accessible`, `accessibilityLabel`, `accessibilityRole`, `accessibilityHint`; info tidak hanya lewat warna.

### Week 3 — Sprint 02: Authentication & Local Data Security (`week3.pptx`)
- **Auth Flow** -> halaman Register, Login, Logout, validasi input (kosong/format), password masked (tidak plaintext), error feedback jelas.
- **Pemisahan Data Biasa vs Sensitif** -> data biasa (tema/bahasa) di AsyncStorage; data sensitif (token/session/credential) di **Expo SecureStore** (terenkripsi).
- **Session Cleanup** -> Logout menghapus token/session sensitif dan mengembalikan user ke layar Login.
- **Security Test Matrix** -> uji valid credential, wrong credential, empty input, logout, penyimpanan data sensitif.
- Accessibility dari Week 2 tetap dipertahankan pada form auth.

### Week 4 — Sprint 03: Data Modeling + RESTful API (`week4.pptx`)
- **Data Model / DTO** -> mapping response JSON server ke struktur data yang dibutuhkan UI (hanya field relevan).
- **Integrasi REST API (`fetch` / `axios`)** -> operasi HTTP (`GET`, `POST`, `PUT/PATCH`, `DELETE`) & JSON parsing.
- **Data Dinamis** -> menggantikan data statis/hardcoded di UI Week 2 dengan data nyata dari API.

### Week 5 — Sprint 04: Secure API (`week5.pptx`)
- **Token-Based Auth (JWT / Bearer Token)** -> `POST /login` mengembalikan access token, disimpan di `SecureStore`.
- **Authorization Header / Interceptor** -> setiap request ke protected endpoint otomatis menyertakan `Authorization: Bearer <token>`.
- **HTTPS (TLS)** -> wajib untuk komunikasi production (data in transit).
- **Protected Endpoint & Logout** -> request tanpa token valid ditolak (`401`); logout menghapus token dan mengarahkan ke `/login`.
- *(Konsep refresh token diperkenalkan untuk manajemen masa berlaku token.)*

### Week 6 — Sprint 05: Error Handling & Offline (`week6.pptx`)
- **HTTP Status Handling** -> tangani `2xx` (sukses), `4xx` (client error: 400/401/403/404), `5xx` (server error: 500/503), network error.
- **5 UI State API** -> `Idle`, `Loading`, `Success`, `Error`, `Empty`.
- **Timeout Handling** -> batas waktu request (contoh 10–30 detik) agar app tidak terlihat hang.
- **Offline Handling & Retry** -> deteksi tidak ada internet, pesan jelas (*"Tidak ada koneksi internet. Periksa koneksi Anda dan coba lagi."*), tombol **Coba Lagi** (retry); jangan tampilkan data lama/kosong tanpa feedback.

### Week 7 — Sprint 06: Device Sensor (`week7.pptx`)
- **Akses Sensor (`expo-sensors`)** -> minimal Accelerometer (`X, Y, Z` real-time); referensi tambahan: Gyroscope, Magnetometer, Camera.
- **Runtime Permission** -> minta izin saat runtime, tangani kondisi *granted* vs *denied* (dengan opsi buka pengaturan jika ditolak).
- **Pemrosesan & Interaksi Sensor** -> olah nilai sensor (mis. threshold deteksi goyang/shake), tampilkan real-time di UI + feedback (`Vibration` / `Alert` / status UI).
- **Cleanup Listener** -> `subscription.remove()` saat komponen unmount.

### Week 9 (`week9.pptx` — berjudul *Week 8: Multi-Threading & Komputasi Asinkron*)
- **Async/Await + `try/catch`** -> request API & operasi berat non-blocking agar UI thread tidak freeze.
- **Tri-State Async (`useState`)** -> `loading` (`ActivityIndicator`), `error` (pesan gagal), `data` (`FlatList`).
- **`useEffect` Aman & Cleanup** -> fungsi async dideklarasikan di dalam `useEffect`, dependency array tepat (`[]` / `[id]`), batalkan request dengan `AbortController` saat unmount.
- **Parallel vs Serial Async** -> `Promise.all()` (fail-fast untuk proses krusial) atau `Promise.allSettled()` (resilient untuk multi-widget/notifikasi).
- **Studi Kasus CRUD Async** -> `GET`, `POST`, `PATCH` + refresh/reload daftar + loading & error state.

### Week 10 — Sprint 08: Location-Based Services (`week10.pptx`)
- **GPS Location (`expo-location`)** -> runtime foreground permission, ambil `latitude`, `longitude`, dan `accuracy`.
- **Maps SDK** -> tampilkan peta, camera position, dan marker lokasi pengguna/kampus.
- **Reverse Geocoding** -> konversi koordinat GPS menjadi alamat terbaca.
- **Geofencing** -> batas area virtual (pusat + radius kampus), deteksi *enter*/*exit* area, tampilkan notifikasi/status.
- **Battery Optimization** -> atur interval update, akurasi sesuai kebutuhan, distance-based update, hentikan listener saat tidak dipakai.

### Week 11 — Sprint 09: Push Notification (`week11.pptx`)
- **Registrasi Perangkat (`expo-notifications`)** -> runtime notification permission, ambil Expo Push Token, kirim & simpan token ke backend (hapus saat logout).
- **Android Notification Channel** -> atur kategori/prioritas/suara notifikasi.
- **Pengiriman Push dari Backend** -> server mengirim payload `{ title, body, data: { screen, id } }` lewat Expo Push Service / FCM.
- **Handling 3 Lifecycle State** -> `Foreground`, `Background`, `Terminated`.
- **Notification Tap / Deep Linking** -> listener saat notifikasi ditekan, baca `data.screen` & `data.id`, arahkan langsung ke layar tujuan.

### Week 12 — Sprint 10: State Management & App Lifecycle (`week12.html`)
- **Cakupan State Tepat** -> Local (`useState`), Global (`Context API` atau `Zustand` untuk profil/auth lintas layar), Server (data API dengan loading/success/error).
- **State Persistence & Hydration** -> simpan preferensi/data non-sensitif di `AsyncStorage` dan pulihkan saat app restart (tanpa menyimpan rahasia/token di plain storage).
- **AppState Lifecycle** -> subscribe `AppState.addEventListener('change', ...)` untuk merespons `active`, `inactive`, `background`; simpan kondisi penting saat pindah background; wajib `subscription.remove()` saat cleanup.

### Week 13 — Sprint 11: Performance Optimization & Memory Management (`week13.html`)
- **Performance Monitoring (Baseline)** -> ukur FPS, startup time, responsiveness, CPU, dan RAM (DevTools / React Profiler / Android Studio Profiler) sebelum & sesudah optimasi.
- **Rendering Optimization** -> `React.memo`, `useMemo`, `useCallback`, dan pemisahan komponen berdasarkan hasil profiling.
- **Memory Leak Prevention & Cleanup** -> bersihkan event listener, subscription, timer (`clearTimeout`/`clearInterval`), dan network request (`AbortController`) di cleanup `useEffect`.
- **Data & Image Optimization** -> resize/kompresi gambar sesuai ukuran UI, optimasi `FlatList`, pagination, lazy loading.

### Week 14 — Sprint 12: Production Readiness & Release Engineering (`week14.html`)
- **Responsive Final Polish** -> konsisten di HP kecil, HP besar, tablet, safe area, orientasi & platform; dark/light mode konsisten.
- **Defensive Error Handling** -> tangani network timeout, API failure, invalid response (validasi format), dan unexpected state (`ErrorBoundary` + fallback UI tanpa membocorkan stack trace).
- **Pemisahan Environment** -> config `development` vs `production` (HTTPS API URL, debug mode mati di production, tidak ada secret di `EXPO_PUBLIC_*`).
- **Security Audit** -> tidak ada API secret/private key/credential demo terbuka di production, permission minimal, controlled logging (tanpa token/data sensitif).
- **App Identity & Versioning** -> nama app, Application ID / Bundle Identifier, `version`, `versionCode` / `buildNumber`, icon, splash screen.
- **EAS Build & Final QA** -> build production (`APK`/`AAB`/`IPA`), uji di perangkat fisik (bukan hanya Expo Go), dokumentasi bukti QA.

---

## Checklist Singkat Mapping ke KampusCare

- [ ] **UI & Aksesibilitas (W2, W14)** -> layout fleksibel HP/tablet + safe area + dark mode + `accessibilityLabel`/`Role`/`Hint` + target sentuh nyaman.
- [ ] **Auth & Keamanan Lokal (W3, W5, W14)** -> Register/Login/Logout, token JWT di `SecureStore`, header `Authorization: Bearer`, `401` auto-logout, HTTPS di production, debug/demo login ter-guard `__DEV__`.
- [ ] **API, Async & Error Handling (W4, W6, W9, W14)** -> DTO mapping, CRUD async (`GET/POST/PATCH/DELETE`), `try/catch`, timeout, `AbortController`, 5 UI state (`Idle`/`Loading`/`Success`/`Error`/`Empty`), offline detection + tombol retry, validasi response, `ErrorBoundary`.
- [ ] **Sensor Perangkat (W7)** -> minimal Accelerometer/Camera dengan runtime permission, penanganan *denied*, interaksi/feedback nyata (mis. kompresi foto / shake / orientasi), cleanup listener.
- [ ] **Location-Based Services (W10)** -> GPS (`expo-location`), peta + marker, reverse geocoding, geofence area kampus, optimasi baterai & cleanup watcher.
- [ ] **Push Notification (W11)** -> permission notifikasi, registrasi/hapus push token (`POST`/`DELETE /api/push/token`), channel Android, payload `{ title, body, data: { screen, id } }`, deep link saat di-tap.
- [ ] **State & Lifecycle (W12)** -> Global state konsisten lintas tab/screen, persistensi `AsyncStorage` (data non-sensitif), listener `AppState` + cleanup.
- [ ] **Performance & Memory (W13)** -> kompresi gambar, `FlatList` optimal/pagination, memoization berbasis profiling, cleanup semua listener/timer/request, catatan baseline before/after.
- [ ] **Release & QA (W14)** -> `app.json` & `eas.json` lengkap, logging aman di production, EAS build APK/AAB terinstal & diuji di perangkat fisik.
