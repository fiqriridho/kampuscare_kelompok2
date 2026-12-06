PRD - Aplikasi Pelaporan Kerusakan Gedung
6 Des 2026 · @novi
1. Ringkasan
KampusCare menambahkan foto kerusakan langsung dari kamera (expo-camera) dan dokumen pendukung (expo-document-picker). Laporan dan lampirannya disimpan lokal di perangkat, lalu dapat dilihat kembali pada Profil.
Aplikasi memiliki tiga menu utama di bilah bawah: Dashboard (kiri), Kamera (tengah), dan Profil (kanan).
Item
Keterangan
Produk
KampusCare (React Native, Expo Router, Supabase Auth, penyimpanan lokal)
Fitur
Pelaporan kerusakan fasilitas gedung dengan lampiran foto dan dokumen
Library Expo Device Access
expo-camera (wajib), expo-document-picker (wajib)
Di luar cakupan
Lokasi/GPS dan galeri foto
Acuan
Modul 5 Pemrograman Mobile: Device Access (v3.1, Agustus 2026)
Platform
Android dan iOS (Expo)
2. Latar Belakang dan Sasaran
Form laporan sebelumnya menyimpan teks ke Supabase. Laporan kini disimpan lokal agar pengguna dapat melihat riwayatnya di Profil tanpa mengunggah isi laporan dan lampiran ke server.
Masalah
• Nama gedung dan ruangan tergabung dalam satu kolom lokasi, sehingga sulit dipilah dan dicari.
• Jenis kerusakan tidak terstruktur, jadi sulit dipilah per tim teknisi.
• Tidak ada bukti visual maupun dokumen pendukung (misalnya surat tugas atau hasil inspeksi).
Sasaran
1.  Setiap laporan memuat nama gedung dan ruangan (diisi sendiri) serta jenis kerusakan (dari pilihan baku).
2.  Setiap laporan memiliki minimal satu foto yang diambil langsung lewat kamera aplikasi.
3.  Pelapor dapat melampirkan satu dokumen pendukung bila perlu.
4.  Mahasiswa memenuhi target Modul 5: mengelola permission dan memakai expo-camera serta expo-document-picker.
Metrik keberhasilan
Metrik
Target
Laporan yang memiliki foto
90% atau lebih
Laporan dengan gedung dan jenis kerusakan terisi
100%
Waktu mengisi dan mengirim satu laporan
Kurang dari 2 menit
Penyimpanan laporan lokal berhasil (tanpa error)
95% atau lebih
3. Pengguna dan Skenario
Peran
Kebutuhan
Akses
Pelapor (mahasiswa, dosen, staf)
Melaporkan kerusakan dengan cepat dan disertai bukti
Wajib login (Supabase Auth)
Tim pemeliharaan
Tidak menerima laporan lokal dari aplikasi ini
Laporan hanya tersedia pada perangkat pelapor
Skenario utama. Dina menemukan proyektor mati di Ruang 308, GKB 2. Ia membuka detail ruangan, menekan "Laporkan Kendala di Ruangan Ini", dan melihat gedung serta ruangan sudah terisi otomatis. Ia memilih jenis kerusakan "Listrik/Elektronik", memotret proyektor dengan kamera aplikasi, menambahkan foto surat peminjaman ruang sebagai dokumen, lalu mengirim laporan.
4. Ruang Lingkup
Termasuk (in scope)
• Navigasi bilah bawah dengan tiga menu (Dashboard, Kamera, Profil); form laporan dengan field terstruktur: gedung, ruangan, jenis kerusakan, tingkat keparahan, deskripsi.
• Pengambilan foto dengan expo-camera (halaman kamera sendiri, preview, ulangi foto).
• Unggah dokumen dengan expo-document-picker (PDF, gambar, Word).
• Penyimpanan laporan dan lampiran secara lokal; riwayat ditampilkan di Profil.
• Penanganan permission kamera (minta, tolak, buka pengaturan).
Tidak termasuk (out of scope)
• Lokasi/GPS (expo-location) dan pemilihan foto dari galeri.
• Pelacakan status laporan, notifikasi push, dan komentar teknisi.
• Dashboard admin dan pengeditan atau penghapusan laporan.
• Sinkronisasi laporan lokal ke server atau perangkat lain.
5. Kebutuhan Fungsional
5.1 Field form laporan
Field
Tipe
Wajib
Aturan
Nama gedung
Teks (isi sendiri)
Ya
Diketik sendiri oleh pelapor (mis. GKB 2), minimal 2 karakter. Terisi otomatis bila dibuka dari detail ruangan, tetap dapat diubah
Ruangan
Teks (isi sendiri)
Ya
Diketik sendiri (mis. Ruang 308), minimal 2 karakter. Terisi otomatis dari ruangan terpilih, tetap dapat diubah
Jenis kerusakan
Pilihan
Ya
Listrik/Elektronik, AC/Pendingin, Air/Sanitasi, Furnitur, Bangunan (atap, dinding, lantai), Jaringan/IT, Lainnya
Tingkat keparahan
Pilihan
Ya
Ringan, Sedang, Berat
Deskripsi
Teks panjang
Ya
Minimal 10 karakter, dipangkas spasi (trim)
Foto kerusakan
Gambar dari kamera
Ya
1 sampai 3 foto
Dokumen pendukung
File
Tidak
1 file, maksimal 5 MB
5.2 Fitur kamera (expo-camera)
ID
Kebutuhan
Prioritas
CAM-01
Menu Kamera di bilah bawah (tengah) dan tombol "Ambil Foto" pada form membuka halaman kamera (kamera.tsx)
Wajib
CAM-02
Halaman kamera meminta izin lewat useCameraPermissions() sebelum menampilkan CameraView
Wajib
CAM-03
Bila izin ditolak, tampil penjelasan dan tombol "Minta Izin Lagi" serta "Buka Pengaturan" (Linking.openSettings())
Wajib
CAM-04
Tombol rana memanggil takePictureAsync dengan kualitas 0,7 untuk menekan ukuran file
Wajib
CAM-05
Setelah memotret, tampil preview dengan pilihan "Ulangi" dan "Gunakan Foto"
Wajib
CAM-06
Foto yang dipakai tampil sebagai thumbnail di form dan dapat dihapus
Wajib
CAM-07
Tombol ganti kamera depan/belakang (facing)
Sebaiknya ada
CAM-08
Tombol flash (flash on/off)
Sebaiknya ada
CAM-09
Maksimal 3 foto; tombol kamera nonaktif setelah batas tercapai
Wajib
5.3 Fitur unggah dokumen (expo-document-picker)
ID
Kebutuhan
Prioritas
DOC-01
Tombol "Pilih Dokumen" memanggil getDocumentAsync
Wajib
DOC-02
Tipe file yang diizinkan: PDF, JPG/PNG, DOC/DOCX
Wajib
DOC-03
copyToCacheDirectory: true agar file dapat dibaca dan disalin ke penyimpanan lokal permanen
Wajib
DOC-04
Bila result.canceled bernilai true, form tidak berubah dan tidak ada error
Wajib
DOC-05
Tampilkan nama file, ukuran (KB/MB), dan tombol hapus setelah dipilih
Wajib
DOC-06
File di atas 5 MB ditolak dengan pesan yang jelas
Wajib
DOC-07
Hanya satu dokumen per laporan; memilih ulang menggantikan yang lama
Wajib
5.4 Pengiriman laporan
ID
Kebutuhan
Prioritas
SUB-01
Validasi field wajib sebelum kirim; pesan error per field
Wajib
SUB-02
Simpan data laporan dan salinan foto/dokumen ke penyimpanan lokal perangkat; jangan unggah isi laporan ke server
Wajib
SUB-03
Tombol kirim nonaktif dan menampilkan loading selama proses
Wajib
SUB-04
Bila penyimpanan lokal gagal, data form tetap ada untuk dicoba lagi dan laporan tidak tampil sebagai berhasil
Wajib
SUB-05
Setelah sukses, tampil konfirmasi dan kembali ke beranda
Wajib
5.5 Navigasi bilah bawah (3 menu utama)
Bilah bawah tampil di semua layar utama dan dibuat dengan tab Expo Router (app/(tabs)/_layout.tsx). Layar login, daftar, detail, dan form laporan berada di luar tab.
Posisi
Menu
Isi layar
Prioritas
Kiri
Dashboard
Beranda saat ini (index.tsx): sambutan, tombol Lapor Kerusakan, daftar ruangan, dan daftar laporan terbaru dari Supabase
Wajib
Tengah
Kamera
Langsung membuka kamera (expo-camera). Setelah foto dipakai, aplikasi membuka form laporan dengan foto sudah terlampir
Wajib
Kanan
Profil
Email pengguna, tombol Keluar (logout), jumlah dan riwayat laporan lokal milik pengguna
Wajib
ID
Kebutuhan
Prioritas
NAV-01
Menu Kamera berada di tengah dengan ikon lebih besar dan warna menonjol sebagai aksi utama
Wajib
NAV-02
Menu aktif ditandai warna dan label; ikon dan label memakai Bahasa Indonesia
Wajib
NAV-03
Pengguna yang belum login diarahkan ke layar login, bukan ke tab
Wajib
NAV-04
Berpindah tab tidak menghapus isian form yang belum terkirim
Sebaiknya ada
NAV-05
Keluar dari Profil mengakhiri sesi Supabase dan kembali ke layar login
Wajib
NAV-06
Layar Kamera mematikan kamera saat tab tidak aktif agar hemat baterai
Wajib
6. Alur Pengguna dan Permission
Alur utama
1.  Pengguna login dan masuk ke tab Dashboard, lalu menekan "Lapor Kerusakan" di dashboard atau "Laporkan Kendala di Ruangan Ini" di detail ruangan.
2.  Form terbuka; gedung dan ruangan terisi otomatis bila berasal dari detail ruangan.
3.  Pengguna memilih gedung, jenis kerusakan, tingkat keparahan, dan menulis deskripsi.
4.  Pengguna menekan "Ambil Foto". Aplikasi memeriksa izin kamera (lihat tabel di bawah), lalu membuka kamera.
5.  Pengguna memotret, melihat preview, dan memilih "Gunakan Foto" atau "Ulangi". Satu foto cukup; tombol ambil foto lagi tidak ditampilkan setelah foto terpasang.
6.  (Opsional) Pengguna menekan "Pilih Dokumen" dan memilih file dari penyimpanan perangkat.
7.  Pengguna menekan "Simpan Laporan". Aplikasi memvalidasi dan menyimpan laporan beserta lampiran ke perangkat, lalu menampilkan konfirmasi.
Jalur cepat lewat menu Kamera. Pengguna menekan menu Kamera di tengah bilah bawah, memotret kerusakan, memilih "Gunakan Foto", lalu form laporan terbuka dengan foto sudah terlampir. Pengguna melengkapi gedung, jenis kerusakan, dan deskripsi, lalu menyimpan laporan.
Penanganan permission dan kondisi khusus
Kondisi
Perilaku aplikasi
Izin kamera belum diminta
Tampil layar penjelasan singkat dan tombol "Izinkan Kamera" (requestPermission)
Izin ditolak
Tampil pesan alasan izin dibutuhkan, tombol "Minta Izin Lagi", dan "Buka Pengaturan"
Izin ditolak permanen
Hanya tombol "Buka Pengaturan"; form tetap bisa diisi, tetapi pengiriman butuh minimal satu foto
Pengguna menutup kamera tanpa memotret
Kembali ke form tanpa perubahan
Pengguna membatalkan pemilih dokumen
canceled: true, form tidak berubah
Dokumen lebih dari 5 MB
Ditolak dengan pesan "Ukuran file maksimal 5 MB"
Perangkat tanpa kamera (mis. simulator)
Pesan "Kamera tidak tersedia di perangkat ini"
Pemilih dokumen memakai pemilih file bawaan sistem sehingga tidak memerlukan izin tersendiri.
7. Data dan Integrasi
Supabase Auth tetap dipakai untuk login. Isi laporan dan lampiran tidak dikirim ke Supabase.
Penyimpanan lokal. Android/iOS menyimpan berkas di direktori dokumen aplikasi dan metadata di `riwayat-laporan.json`. Web menyimpan metadata dan lampiran di IndexedDB. Riwayat difilter berdasarkan ID akun dan hanya ditampilkan pada perangkat yang menyimpannya.
Data lokal setiap laporan: id, gedung, ruangan, jenis kerusakan, tingkat keparahan, deskripsi, URI foto, URI/nama/ukuran dokumen opsional, ID pengguna, dan waktu pembuatan. Foto dan dokumen disalin ke penyimpanan lokal permanen sebelum laporan dinyatakan tersimpan.
Perubahan teknis
• Instal: npx expo install expo-camera expo-document-picker expo-file-system.
• app.json: tambahkan plugin expo-camera dengan teks izin dalam Bahasa Indonesia (mis. "KampusCare memakai kamera untuk memotret kerusakan"). Android memakai izin CAMERA, iOS memakai NSCameraUsageDescription.
• File baru: app/(tabs)/_layout.tsx, app/(tabs)/dashboard.tsx, app/(tabs)/kamera.tsx, app/(tabs)/profil.tsx, services/localReportService.ts, data/damageTypes.ts.
• File diubah: app/laporan-kerusakan.tsx, services/reportService.ts, app/_layout.tsx (arahkan ke grup (tabs) dan pindahkan isi index.tsx ke tab Dashboard).
• Foto dari kamera diteruskan kembali ke form lewat state bersama (context atau parameter route) berupa daftar uri.
8. Kebutuhan Non-Fungsional
Aspek
Kebutuhan
Performa
Kamera siap dalam 2 detik setelah izin diberikan; satu foto dikompres ke kurang dari 1 MB
Keandalan
Penyimpanan tidak bergantung pada jaringan; pesan error lokal jelas dan data form tidak hilang bila gagal
Keamanan
Hanya pengguna login yang dapat menyimpan laporan; riwayat dibatasi berdasarkan ID pengguna dan file tetap dalam penyimpanan aplikasi
Privasi
Kamera hanya aktif saat halaman kamera terbuka; foto tidak disimpan ke galeri perangkat
Usability
Teks tombol dalam Bahasa Indonesia; area sentuh minimal 44 px; gaya mengikuti UIstyles.ts (tema merah tua)
Kompatibilitas
Android 8 ke atas dan iOS 15 ke atas melalui Expo Go atau development build
Kode
TypeScript tanpa any; kode dibagi per section dan bernomor seperti panduan modul
9. Kriteria Penerimaan dan Pengujian
No
Skenario
Hasil yang diharapkan
1
Buka form dari detail Ruang 308
Gedung "GKB 2" dan ruangan terisi otomatis
2
Kirim tanpa memilih jenis kerusakan
Ditolak dengan pesan pada field tersebut
3
Kirim tanpa foto
Ditolak: "Minimal satu foto diperlukan"
4
Tekan "Ambil Foto" pertama kali, pilih "Izinkan"
Kamera tampil; foto diambil dan muncul di preview
5
Tolak izin kamera
Penjelasan dan tombol "Buka Pengaturan" tampil; aplikasi tidak crash
6
Pilih "Ulangi" pada preview
Foto dibuang, kamera aktif kembali
7
Ambil foto keempat
Tombol kamera nonaktif setelah foto ketiga
8
Pilih PDF 2 MB
Nama dan ukuran file tampil di form
9
Pilih file 8 MB
Ditolak: "Ukuran file maksimal 5 MB"
10
Batalkan pemilih dokumen
Form tidak berubah, tanpa error
11
Simpan laporan lengkap
Laporan dan lampiran tersimpan lokal, tampil pada riwayat Profil, konfirmasi tampil
12
Simpan saat internet mati
Laporan tetap tersimpan lokal tanpa koneksi internet
Fitur dianggap selesai bila seluruh 12 skenario lulus di minimal satu perangkat Android dan satu perangkat iOS (atau emulator untuk iOS), serta kedua library Expo dipakai secara nyata di alur laporan.
Skenario tambahan untuk navigasi
13.  Buka aplikasi setelah login: bilah bawah menampilkan Dashboard (kiri), Kamera (tengah), Profil (kanan), dengan Dashboard aktif.
14.  Tekan menu Kamera lalu ambil foto: form laporan terbuka dengan foto terlampir.
15.  Tekan Keluar di Profil: sesi berakhir dan layar login tampil.
10. Risiko, Asumsi, dan Tahapan
Risiko
Dampak
Mitigasi
Pengguna menolak izin kamera
Tidak bisa melampirkan foto
Penjelasan alasan izin dan jalan pintas ke pengaturan
Foto berukuran besar
Unggah lambat, kuota boros
Kualitas 0,7 dan batas 3 foto
Kamera tidak berfungsi di simulator
Sulit diuji
Uji di perangkat fisik lewat Expo Go
Kebijakan Penyimpanan perangkat penuh
Laporan gagal disimpan
Tampilkan error dan pertahankan isian form
Data aplikasi dihapus atau aplikasi dipasang ulang
Riwayat lokal hilang
Jelaskan bahwa laporan hanya tersimpan pada perangkat ini
Asumsi
• Nama gedung dan ruangan diisi bebas oleh pelapor; data ruangan yang ada hanya dipakai untuk pengisian otomatis dan bukan batasan.
• Login, beranda, dan detail ruangan yang sudah ada tidak diubah selain tombol menuju form.
• Laporan lokal tidak tersedia bagi tim pemeliharaan atau perangkat lain.
Tahapan implementasi
1.  Persiapan: instal library dan atur app.json.
2.  Navigasi bilah bawah (Dashboard, Kamera, Profil) dan form terstruktur: input gedung dan ruangan, pilihan jenis kerusakan, keparahan, validasi.
3.  Kamera: kamera.tsx, permission, preview, thumbnail di form.
4.  Dokumen: pemilih file, validasi ukuran, tampilan file terpilih.
5.  Integrasi: localReportService.ts, penyimpanan laporan dan lampiran di perangkat.
6.  Pengujian 12 skenario, perbaikan, dan demo.