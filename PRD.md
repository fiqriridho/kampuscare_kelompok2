# Pembagian Live Coding — Modul 6 (Notifikasi Lokal Status Aktif)

Acuan: soal live coding Modul 6 (*Push Notification*) pada repo `kampuscare_kelompok2`.

> **Status repo saat ini:** fitur Status Aktif sudah ada (`syncActiveReportNotification` di `src/services/localNotificationService.ts`, dipanggil dari `src/app/lacak-pelaporan.tsx`), begitu juga listener perutean di `src/app/_layout.tsx`.
> Aplikasi juga sudah punya **remote push** (Expo Push Token, `src/services/pushNotificationService.ts`, layar `/push`) untuk rubrik tugas.
> Larangan "tidak perlu remote push" di bawah hanya berlaku untuk **pengerjaan saat live coding**; jangan hapus atau ubah fitur push yang sudah ada.

## Ketentuan Live Coding
- Fokus **100% notifikasi lokal** (`expo-notifications`), **tidak perlu** remote push / Expo Push Token / FCM.
- Pilih opsi **Status Aktif**: tampil selama kondisi aktif, hilang otomatis saat selesai.
- Pakai data/fitur aplikasi yang sudah ada.
- Pakai **Android channel** & **notification ID tetap** agar tidak duplikat.
- Klik notifikasi mengarah ke halaman terkait via **`data` payload**.
- **Dilarang tambah dependency baru** saat live coding & jangan merusak fitur lama.
- Boleh buka dokumentasi resmi Expo, **dilarang pakai AI**.

## Prasyarat Wajib Sebelum Live Coding
- Pastikan `expo-notifications` **sudah terinstall hari ini**:
  ```bash
  npx expo install expo-notifications
  ```
- Tambah plugin `"expo-notifications"` di `app.json` (jika belum ada).
- Tidak perlu menambah `@react-native-async-storage/async-storage` (proyek ini sudah memakai `expo-secure-store`).

---

## Kontrak Bersama (Sepakati di Awal)
- **Android Channel ID:** `'active-report-status'`
- **Notification ID tetap:** `'active-report-status'` *(mencegah notifikasi duplikat)*
- **Payload `data`:**
  ```json
  { "screen": "/lacak-pelaporan" }
  ```
  *(opsional untuk detail spesifik: `{ "screen": "/detail-laporan", "id": "<report_id>" }`)*
- **Definisi laporan aktif** (sesuai `src/app/lacak-pelaporan.tsx`):
  ```ts
  ["dikirim", "diterima", "diproses"].includes(report.status ?? "dikirim")
  ```

---

## Orang 1 — Service Notifikasi & Sinkronisasi Status Aktif

**Fokus file:**
- `src/services/localNotificationService.ts` *(sudah ada; tulis ulang bagian Status Aktif saat live coding)*
- `src/app/lacak-pelaporan.tsx` *(panggil fungsi sinkronisasi)*

**Tugas:**
1. Pasang `Notifications.setNotificationHandler(...)` di top-level agar spanduk & suara muncul saat app *foreground*.
2. Buat fungsi setup `ensureNotificationSetup()`:
   - Buat Android Notification Channel (`Platform.OS === 'android'`):
     `setNotificationChannelAsync('active-report-status', { name: 'Status Laporan Aktif', importance: AndroidImportance.HIGH })`.
   - Minta izin runtime (`getPermissionsAsync()` -> `requestPermissionsAsync()`).
3. Buat fungsi `syncActiveReportNotification(activeCount: number)`:
   - Jika `activeCount > 0` -> panggil `scheduleNotificationAsync` dengan:
     - `identifier: 'active-report-status'`
     - `content: { title, body, data: { screen: '/lacak-pelaporan' } }`
     - `trigger: null` *(sertakan `channelId: 'active-report-status'` di Android)*
   - Jika `activeCount === 0` -> panggil:
     - `cancelScheduledNotificationAsync('active-report-status')`
     - `dismissNotificationAsync('active-report-status')`
4. Panggil `syncActiveReportNotification(activeReports.length)` di dalam `loadReports()` pada `src/app/lacak-pelaporan.tsx`.

**Checklist Orang 1:**
- [ ] `setNotificationHandler` aktif di top-level.
- [ ] Android Notification Channel `'active-report-status'` dibuat.
- [ ] Izin notifikasi ditangani (granted & denied).
- [ ] Notifikasi memakai `identifier: 'active-report-status'`.
- [ ] Notifikasi otomatis hilang saat `activeCount === 0`.

---

## Orang 2 (Fiqri) — Listener, Perutean Payload & Pengujian

**Fokus file:**
- `src/app/_layout.tsx`

**Tugas:**
1. Buat fungsi `routeFromNotification(data)`:
   - Gunakan `useRouter()` dari `expo-router`.
   - Jika `data?.screen === '/lacak-pelaporan'` -> `router.push('/lacak-pelaporan')`.
   - Jika `data?.screen === '/detail-laporan'` dan `data?.id` ada -> `router.push({ pathname: '/detail-laporan', params: { id: String(data.id) } })`.
   - Fallback aman jika payload kosong / tidak dikenal (jangan sampai crash).
2. Pasang handler **3 lifecycle** di `src/app/_layout.tsx` dalam `useEffect`:
   - **Foreground / Background (tap):** `Notifications.addNotificationResponseReceivedListener(...)`
   - **Cold-start (app mati):** `Notifications.getLastNotificationResponseAsync()` *(simpan `lastIdentifier` di `useRef` agar tidak redirect ganda)*
   - **Cleanup wajib:** panggil `subscription.remove()` pada return `useEffect`.
3. Pimpin pengujian akhir end-to-end di perangkat fisik.

**Checklist Orang 2:**
- [ ] Fungsi `routeFromNotification(data)` menangani `/lacak-pelaporan` & `/detail-laporan`.
- [ ] Listener tap (`addNotificationResponseReceivedListener`) terpasang & di-cleanup (`.remove()`).
- [ ] Cold-start (`getLastNotificationResponseAsync`) tertangani tanpa navigasi ganda.
- [ ] Tidak merusak alur splash screen / fonts / `AuthProvider` yang sudah ada.

---

## Skenario Pengujian Bersama
1. **Ada laporan aktif** (`dikirim` / `diterima` / `diproses`) -> notifikasi muncul **1× (tidak duplikat)** meski layar di-refresh berkali-kali.
2. **Tap di Foreground** -> langsung pindah ke `/lacak-pelaporan`.
3. **Tap di Background** -> app terbuka & langsung pindah ke `/lacak-pelaporan`.
4. **Tap saat Terminated (app ditutup paksa)** -> cold-start langsung masuk `/lacak-pelaporan`.
5. **Semua laporan selesai** (`activeCount === 0`) -> notifikasi otomatis hilang dari notification tray.

## 4 API Resmi Expo untuk Referensi Besok
1. `Notifications.setNotificationHandler`
2. `Notifications.setNotificationChannelAsync`
3. `Notifications.scheduleNotificationAsync` + `cancelScheduledNotificationAsync` / `dismissNotificationAsync`
4. `Notifications.addNotificationResponseReceivedListener` + `Notifications.getLastNotificationResponseAsync`
