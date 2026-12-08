PRD - Perombakan Tampilan KampusCare (Tema Merah Profesional)
6 Des 2026 · @novi
1. Ringkasan
KampusCare dirombak tampilannya menjadi satu bahasa visual yang profesional: tema merah tua dan merah tegas di atas latar netral, satu keluarga huruf (Plus Jakarta Sans), ikon vektor sebagai pengganti emoji dan simbol teks, serta komponen yang seragam di semua layar. Perombakan ini mengubah tampilan dan tata letak, serta menambah halaman Profil dengan riwayat dan pelacakan laporan; logika login, laporan, kamera, dan unggah dokumen tidak berubah.
Item
Keterangan
Produk
KampusCare (React Native, Expo Router, Supabase)
Jenis perubahan
Redesain visual, perapian konten, dan halaman Profil dengan riwayat serta pelacakan laporan
Warna utama
Merah tua #7F1D1D (header, identitas) dan merah aksi #B91C1C (tombol utama)
Huruf
Plus Jakarta Sans (Regular, Medium, SemiBold, Bold) lewat expo-font
Ikon
Ionicons dari @expo/vector-icons; emoji tidak dipakai
Layar tercakup
Login, Daftar, Dashboard, Detail Ruangan, Detail Lokasi, Form Laporan, Kamera, Profil, Riwayat Pelaporan, Lacak Pelaporan, Detail Laporan, bilah bawah
PRD terkait
PRD Aplikasi Pelaporan Kerusakan Gedung (fitur kamera, dokumen, bilah bawah)
2. Kondisi Saat Ini dan Masalah
Hasil pemeriksaan source code (src/style/UIstyles.ts, src/app/*.tsx) menunjukkan tampilan sudah memakai merah tua #7F1D1D, tetapi nilai visualnya tersebar dan tidak punya aturan baku.
Aspek
Temuan
Dampak
Warna
Sekitar 25 kode hex tertulis langsung di banyak file; mayoritas abu-abu slate, merah hanya satu tingkat
Merah terlihat datar; sulit diganti seragam
Huruf
Tidak ada fontFamily; memakai huruf bawaan sistem (Roboto di Android, San Francisco di iOS)
Tampilan berbeda antar perangkat
Ukuran huruf
10 ukuran berbeda (11, 12, 13, 14, 15, 17, 18, 24, 26, 28 px) dan bobot hingga 900
Hierarki tidak jelas, judul terlalu tebal
Sudut
5 nilai borderRadius (10, 12, 14, 16, 20)
Bentuk komponen tidak konsisten
Ikon
Tidak ada pustaka ikon; tombol memakai simbol teks seperti "‹ Batal" dan teks "Tampilkan" dan "Sembunyikan" sebagai ganti ikon pada kolom password
Tampilan kurang rapi dan kurang profesional
Emoji
Tidak ada emoji tertanam di kode saat ini; aturan baku belum ada sehingga mudah muncul lagi di teks
Perlu larangan tertulis
Gaya
Gaya login memakai nama loginX, layar lain memakai gaya lokal dan UIstyles; tidak ada komponen bersama
Duplikasi dan perubahan harus dilakukan berulang
Bilah navigasi
Belum ada bilah bawah
Navigasi bergantung tombol di beranda
3. Sasaran dan Ruang Lingkup
Sasaran
1.  Semua warna, huruf, jarak, dan sudut diambil dari satu file tema; tidak ada nilai hex atau ukuran yang ditulis langsung di layar.
2.  Tampilan konsisten di Android dan iOS dengan huruf yang sama.
3.  Tidak ada emoji dan simbol teks sebagai ikon; semua ikon berasal dari Ionicons.
4.  Semua layar memenuhi kontras teks minimal 4,5:1 dan area sentuh minimal 44 px.
5.  Hierarki jelas: satu judul layar, satu aksi utama berwarna merah per layar.
Metrik keberhasilan
Metrik
Awal
Target
Kode hex di luar file tema
Sekitar 25
0
Ukuran huruf berbeda
10
6 (skala baku)
Nilai radius sudut berbeda
5
3
Emoji atau simbol teks sebagai ikon
Ada pada tombol kembali dan password
0
Layar memakai komponen bersama
0
9 dari 9
Termasuk: file tema, komponen bersama, penyesuaian tiap layar, huruf, ikon, perapian teks dan label.
Tidak termasuk: mode gelap, animasi kompleks, ilustrasi atau logo baru, perubahan logika bisnis di luar status laporan, dukungan web.
4. Design System
Semua nilai berikut disimpan di src/theme/ (colors.ts, typography.ts, spacing.ts) dan dipakai lewat nama token.
Prinsip agar tampilan seragam dan mudah dipakai
1.  Satu pola tata letak di semua layar: panel atau kartu besar berujung membulat di atas latar terang, dengan banyak ruang kosong.
2.  Satu gaya field dan tombol: kolom isian berlatar abu-abu muda tanpa garis, tombol merah penuh berujung membulat.
3.  Satu aksi utama per layar, selalu berupa tombol merah dan selalu di posisi yang sama.
4.  Bahasa sehari-hari yang singkat; tidak ada istilah teknis di layar pengguna.
5.  Ilustrasi hanya dipakai di Login, Daftar, dan keadaan kosong. Layar berisi data tetap bersih tanpa dekorasi.
4.1 Warna
Token
Hex
Pemakaian
primary-900
#450A0A
Teks di atas latar merah muda, bayangan
primary-800
#7F1D1D
Header, bilah atas, identitas merek
primary-700
#991B1B
Tombol saat ditekan
primary-600
#B91C1C
Tombol utama, tab aktif, tautan
primary-100
#F1F5F9
Latar ikon, badge ringan
primary-50
#F8FAFC
Latar bagian yang disorot
text-strong
#0F172A
Judul dan teks utama
text-body
#475569
Teks isi
text-muted
#64748B
Keterangan, placeholder
border
#E2E8F0
Garis pembatas, tepi kartu dan input
background
#F8FAFC
Latar layar
surface
#FFFFFF
Kartu dan input
success
#166534 di #F0FDF4
Status berhasil, ruangan kosong
warning
#92400E di #FFFBEB
Status akan dipakai, perhatian
error
#9F1239 di #FFF1F2
Pesan galat (selalu disertai ikon dan teks)
Merah dipakai hemat: header, satu tombol utama per layar, tab aktif, dan aksen kecil. Sisanya netral agar halaman tidak terasa penuh warna merah.
4.2 Tipografi
Huruf Plus Jakarta Sans dimuat dengan @expo-google-fonts/plus-jakarta-sans dan useFonts; splash screen tetap tampil sampai huruf siap. Bobot 800 dan 900 tidak dipakai lagi.
Gaya
Ukuran / tinggi baris
Bobot
Pemakaian
Display
28 / 36
Bold
Judul sambutan di Dashboard
Title
22 / 30
Bold
Judul layar dan kartu utama
Heading
18 / 26
SemiBold
Judul bagian
Body
15 / 22
Regular
Teks isi dan input
Label
14 / 20
SemiBold
Label field, teks tombol
Caption
12 / 16
Medium
Badge, keterangan, tab
Pengaturan teks mengikuti ukuran huruf sistem pengguna, dibatasi maksimal 130% (maxFontSizeMultiplier={1.3}).
4.3 Jarak, sudut, dan bayangan
Aspek
Nilai
Jarak (kelipatan 4)
4, 8, 12, 16, 20, 24, 32 px
Margin samping layar
16 px
Radius
12 px (kolom isian, tombol, badge), 16 px (kartu), 28 px (panel hero dan kartu utama)
Bayangan
Level 1: tipis untuk kartu; Level 2: lebih tegas untuk tombol kamera tengah
Garis
1 px warna border
4.4 Ikon dan aturan emoji
• Ikon memakai Ionicons (@expo/vector-icons, sudah tersedia di Expo), gaya outline; versi solid hanya untuk status aktif.
• Ukuran ikon: 20 px di dalam teks dan tombol, 24 px di bilah dan header, 40 px di keadaan kosong.
• Emoji dan simbol teks sebagai ikon dilarang di seluruh teks aplikasi, termasuk pesan peringatan.
Kebutuhan
Ikon
Kembali
chevron-back
Dashboard
grid-outline
Kamera (tengah)
camera
Profil
person-outline
Lapor kerusakan
construct-outline
Gedung dan ruangan
business-outline, location-outline
Dokumen
document-text-outline
Tampilkan atau sembunyikan password
eye-outline, eye-off-outline
Hapus lampiran
close-circle
Berhasil, peringatan, galat
checkmark-circle, warning, alert-circle
Keluar
log-out-outline
5. Komponen UI Baku
Komponen dibuat di src/components/ui/ dan menggantikan gaya lokal di tiap layar.
Komponen
Varian dan aturan
Button
Primary (latar primary-600, teks putih), Secondary (garis merah, teks merah), Ghost (tanpa latar), Danger (untuk keluar). Tinggi 52 px, radius 12, ikon opsional di kiri, status loading dan nonaktif
TextField
Tinggi 56 px, radius 12, latar abu-abu muda #F3F4F6 tanpa garis, placeholder di dalam kolom, garis merah 1,5 px saat fokus, pesan galat merah di bawah dengan ikon, ikon mata untuk password
Card
Latar putih, radius 12, garis 1 px, bayangan level 1, padding 16
Badge
Pil kecil 12 px dengan ikon kecil; varian ruangan: kosong, dipakai, akan dipakai, perawatan; varian keparahan: ringan, sedang, berat
ScreenHeader
Latar primary-800, judul putih Title, tombol kembali chevron-back
SectionTitle
Judul Heading dengan garis aksen merah pendek di kiri
TabBar
Tiga menu; tab aktif primary-600, tidak aktif text-muted; tombol Kamera di tengah berbentuk lingkaran merah 56 px sedikit menonjol di atas bilah
Banner
Info, sukses, peringatan, galat; selalu ikon + teks, tidak hanya warna
EmptyState
Ikon 40 px, judul, satu kalimat penjelasan, tombol aksi bila perlu
Skeleton
Kotak abu-abu berdenyut saat daftar dimuat, menggantikan teks "memuat"
AttachmentTile
Thumbnail foto atau baris dokumen dengan nama, ukuran, dan ikon hapus
6. Kebutuhan Tampilan per Layar
6.1 Halaman Login (dua peran: Mahasiswa dan Admin)
Catatan ruang lingkup yang berlaku: sesuai keputusan pengguna, aplikasi hanya menggunakan peran Mahasiswa. Pemilih peran, akun, dan beranda Admin tidak diimplementasikan.
Tata letak mengikuti dua gambar acuan dari pengguna: kartu putih berisi panel terang berujung membulat dengan aksen merah tipis (judul, kalimat pendukung, ilustrasi) di satu sisi, dan form bersih di sisi lain. Merah digunakan pada ikon dan aksen, bukan sebagai bidang latar besar; kolom isian berlatar abu-abu muda. Tokoh dan logo pada gambar acuan tidak dipakai ulang; ilustrasi dibuat sendiri atau memakai sumber berlisensi bebas.
Perangkat
Susunan
Ponsel (utama)
Panel terang dengan aksen merah di atas (sekitar 35% tinggi layar, sudut bawah 28 px), form di bawahnya dalam satu layar yang dapat digulir
Tablet atau layar lebar (768 px ke atas)
Dua kolom seperti gambar acuan: panel terang dengan aksen merah di kiri, form di kanan, dalam satu kartu putih
Isi dari atas ke bawah
No
Elemen
Keterangan
1
Panel hero
Latar netral dengan garis aksen primary-600; judul text-strong "Lapor kerusakan kampus, lebih cepat." dan kalimat pendukung "Foto, tulis, kirim. Tim pemeliharaan langsung menerimanya."; ikon ilustrasi bernuansa netral
2
Logo
Penanda KampusCare (ikon bangunan di lingkaran merah) dan nama aplikasi
3
Judul
"Selamat Datang" (Title) dan subjudul "Silakan masuk ke akun Anda"
4
Pemilih peran
Kontrol dua segmen Mahasiswa dan Admin; segmen aktif berlatar merah, teks putih; pilihan awal Mahasiswa
5
Email
Placeholder "Alamat email" di dalam kolom
6
Password
Placeholder "Password"; ikon mata di kanan untuk menampilkan atau menyembunyikan
7
Lupa password
Tautan kecil rata kanan di bawah kolom password
8
Tombol Masuk
Merah penuh; teks berubah menjadi "Masuk sebagai Mahasiswa" atau "Masuk sebagai Admin" sesuai segmen
9
Daftar
"Belum punya akun? Daftar"; hanya tampil pada segmen Mahasiswa
Perbedaan dua peran
Aspek
Mahasiswa
Admin
Akun
Mendaftar sendiri lewat layar Daftar
Dibuat manual oleh pengelola di Supabase; tidak ada pendaftaran
Setelah masuk
Tab Dashboard, Kamera, Profil
Beranda Admin berisi daftar semua laporan (lihat di bawah)
Peran salah
Akun admin yang masuk lewat segmen Mahasiswa ditolak: "Akun ini terdaftar sebagai Admin. Pilih segmen Admin."
Akun mahasiswa yang masuk lewat segmen Admin ditolak: "Akun ini bukan akun Admin."
Tautan Daftar
Tampil
Disembunyikan
Aturan peran dan keamanan
• Peran disimpan di tabel profiles Supabase (kolom role: mahasiswa atau admin). Peran tidak boleh hanya bergantung pada metadata yang dikirim saat daftar, karena pengguna dapat mengubahnya.
• Segmen yang dipilih hanya membantu pengguna. Setelah signInWithPassword berhasil, aplikasi membaca peran dari profiles; bila tidak cocok dengan segmen, sesi diakhiri (signOut) dan pesan galat tampil.
• Akses admin harus dijaga di sisi server lewat kebijakan RLS, bukan hanya di tampilan.
• Akun baru lewat layar Daftar selalu berperan mahasiswa.
Beranda Admin (asumsi minimal, perlu dikonfirmasi)
• Daftar semua laporan terbaru dengan Badge jenis kerusakan dan keparahan, dapat disaring per gedung dan jenis kerusakan.
• Halaman detail laporan menampilkan foto, dokumen, pelapor, dan waktu (hanya baca).
• Admin dapat mengubah status laporan (Diterima, Diproses, Selesai, Ditolak) dari halaman detail; notifikasi belum termasuk.
• Bilah bawah Admin berisi dua menu: Laporan dan Profil.
Keadaan dan galat: tombol Masuk menampilkan indikator saat proses; email atau password salah, koneksi putus, dan peran tidak cocok masing-masing memakai Banner galat di atas tombol dengan ikon dan satu kalimat solusi. Kolom yang kosong ditandai saat tombol ditekan, bukan sebelum itu.
Tidak termasuk: login dengan Google atau Facebook seperti pada gambar acuan, karena autentikasi saat ini memakai email dan password. Dapat ditambahkan kemudian bila diperlukan.
6.2 Halaman Profil, Riwayat, dan Lacak Laporan
Tata letak mengikuti gambar acuan profil dari pengguna: judul di kiri atas, kartu putih berujung membulat berisi avatar bulat, nama, dan email, lalu daftar menu berbaris dengan ikon di kiri dan panah di kanan. Warna oranye diganti merah KampusCare; foto, nama, dan data pada gambar acuan tidak dipakai.
Susunan layar Profil (Mahasiswa)
No
Elemen
Keterangan
1
Latar
Gradien lembut dari primary-50 di bagian atas ke putih
2
Judul
"Profil" (Title). Tanpa tombol kembali karena Profil adalah tab bilah bawah
3
Kartu profil
Card radius 28; avatar lingkaran 80 px berinisial di latar primary-100; nama (bagian email sebelum tanda @ bila nama belum diisi); email; Badge peran "Mahasiswa"
4
Ringkasan
Tiga angka kecil di dalam kartu: Total laporan, Diproses, Selesai
5
Menu "Laporan"
Dua baris: Riwayat Pelaporan dan Lacak Pelaporan. Tiap baris tinggi 64 px, latar putih, radius 16, ikon di kotak primary-100, label SemiBold, panah chevron-forward. Baris Lacak menampilkan Badge jumlah laporan yang masih aktif
6
Tombol Keluar
Di bagian paling bawah layar, terpisah dari menu: tombol garis merah selebar layar dengan ikon log-out-outline dan teks "Keluar"; di bawahnya versi aplikasi (Caption)
Menu pada gambar acuan seperti Bahasa, Mata Uang, Tampilan, Keamanan Aplikasi, Kelola Perangkat, Ganti Password, serta tombol Edit Profil tidak dimasukkan karena tidak diminta. Dapat ditambahkan sebagai baris menu baru tanpa mengubah susunan.
Riwayat Pelaporan
• Daftar laporan milik pengguna, terbaru di atas.
• Tiap kartu berisi thumbnail foto 64 px, "Ruang 308, GKB 2", Badge jenis kerusakan, tanggal (mis. 6 Des 2026), dan Badge status.
• Chip penyaring: Semua, Dikirim, Diproses, Selesai.
• Tarik ke bawah untuk menyegarkan; Skeleton saat memuat; EmptyState "Belum ada laporan" dengan tombol "Buat Laporan".
• Ketuk kartu membuka Detail Laporan.
• Setelah laporan tersimpan, buka Riwayat; tombol Kembali dan tombol Back perangkat mengarah ke Dashboard.
Lacak Pelaporan
• Daftar laporan yang belum selesai, tiap kartu menampilkan batang progres empat tahap.
• Kolom pencarian berdasarkan kode laporan (mis. KC-8F3A21).
• Ketuk kartu membuka Detail Laporan yang sama dengan Riwayat.
Detail Laporan
• Foto kerusakan (dapat digeser), kode laporan, gedung, ruangan, jenis kerusakan, keparahan, deskripsi, dan dokumen (ketuk untuk membuka).
• Linimasa status vertikal: tiap tahap menampilkan tanggal, jam, dan catatan admin bila ada; tahap yang belum tercapai berwarna abu-abu.
Status laporan
Status
Arti
Warna Badge
Dikirim
Laporan sudah masuk
Abu-abu
Diterima
Admin sudah membaca laporan
Biru muda
Diproses
Petugas sedang menangani
Kuning (warning)
Selesai
Perbaikan tuntas
Hijau (success)
Ditolak
Laporan tidak dapat ditindaklanjuti, wajib disertai alasan
Merah muda (error)
Keluar: menekan tombol Keluar menampilkan dialog "Keluar dari akun?" dengan penjelasan "Anda perlu masuk lagi untuk membuat laporan." dan dua tombol, Batal dan Keluar. Setelah dikonfirmasi, aplikasi memanggil signOut, membersihkan data lokal, dan membuka layar Login.
Profil Admin: kartu yang sama dengan Badge "Admin", tanpa ringkasan dan tanpa menu Riwayat atau Lacak; hanya tombol Keluar di bawah.
Kebutuhan data
Catatan implementasi sementara: laporan dan lampiran disimpan lokal. Dashboard, Profil, Riwayat, Lacak, dan Detail membaca data lokal; setelah laporan tersimpan, aplikasi langsung membuka Riwayat. Sinkronisasi Supabase belum digunakan, sehingga status tindak lanjut lokal menampilkan tahap yang belum tercapai sampai mekanisme pembaruan status tersedia.
• Tabel facility_reports mendapat kolom status (bawaan dikirim), ticket_code (unik), dan status_note.
• Tabel baru report_status_history (report_id, status, note, changed_by, created_at) menyimpan tiap perubahan status untuk linimasa. Baris pertama dibuat otomatis saat laporan dikirim.
• RLS: mahasiswa hanya membaca laporan dan riwayat berstatus milik sendiri (user_id = auth.uid()); hanya akun berperan admin yang boleh mengubah status. Kebijakan baca saat ini mengizinkan semua pengguna terautentikasi membaca semua laporan, jadi perlu diperketat agar mahasiswa tidak melihat laporan orang lain.
6.3 Dashboard Utama dan Bilah Bawah
Tata letak mengikuti gambar "After" dari pengguna: header merah tua berisi sapaan dan pencarian; banner laporan tampil sebagai kartu putih yang terpisah secara visual agar tidak menyatu atau bertabrakan dengan header. Berikutnya kategori berbentuk kartu 2 kolom, kartu bergambar yang dapat digeser, dan bilah bawah dengan menu aktif berbentuk pil. Merah dipakai sebagai aksen, bukan ditumpuk pada bidang yang berdekatan. Ilustrasi, foto, nama, dan teks pada gambar acuan tidak dipakai; semuanya dibuat untuk KampusCare.
Susunan dari atas ke bawah
No
Elemen
Keterangan
1
Area header
Latar primary-800, menyatu dengan status bar, sudut bawah 28 px; berisi elemen 2 sampai 4
2
Baris sapaan
Kiri: ikon location-outline, "Halo, {nama}", dan baris kecil "Selamat datang di KampusCare". Kanan: tombol lonceng dan avatar inisial
3
Kolom pencarian
Pil putih penuh lebar, ikon search-outline, placeholder "Cari ruangan atau gedung"
4
Banner utama
Kartu putih; judul text-strong "Ada yang rusak? Laporkan sekarang.", kalimat kecil text-body "Foto, isi detail, lalu simpan laporan.", tombol merah "Lapor Sekarang", ikon pada latar netral di kanan
5
Kategori Kerusakan
Judul bagian dan tautan "Lihat semua"; 4 kartu dalam grid 2 x 2 berisi kotak ikon, nama kategori, dan panah
6
Laporan Terbaru
Judul bagian dan tautan "Lihat semua"; kartu bergambar yang dapat digeser ke samping
7
Bilah bawah
Lihat tabel di bawah
Kategori Kerusakan. Empat kartu: Listrik/Elektronik, AC/Pendingin, Air/Sanitasi, Furnitur. "Lihat semua" menampilkan seluruh jenis kerusakan. Mengetuk kartu membuka Form Laporan dengan jenis tersebut terpilih.
Kartu Laporan Terbaru. Foto kerusakan, nama ruangan dan gedung, jenis kerusakan, dan status. Maksimal 5 laporan milik pengguna; ketuk membuka Detail Laporan.
Lonceng. Memberi titik penanda bila status laporan berubah dan membuka Lacak Pelaporan.
Bilah bawah
Aspek
Ketentuan
Latar
Putih, tinggi 72 px ditambah area aman, sudut atas 20 px, bayangan tipis ke atas
Dashboard dan Profil
Menu aktif berbentuk pil primary-800 dengan ikon solid putih dan label; menu tidak aktif hanya ikon outline abu-abu tanpa label
Kamera (tengah)
Lingkaran merah primary-600 56 px dengan ikon camera putih, menonjol sekitar 16 px di atas bilah; tidak berubah bentuk saat aktif
Area sentuh
Minimal 44 x 44 px; accessibilityLabel tersedia untuk menu yang labelnya tersembunyi
Semua kartu memakai pola yang sama dengan layar lain: latar putih, radius 16, garis 1 px, jarak 16 px.
Layar
Perubahan yang diminta
Login (login.tsx)
Lihat bagian 6.1: panel hero merah dengan ilustrasi, form bersih, pemilih peran Mahasiswa atau Admin, ikon mata pada password, tautan Lupa password dan Daftar
Daftar (signup.tsx)
Gaya sama dengan Login; indikator kekuatan password sederhana; banner sukses hijau dengan ikon centang
Dashboard ((tabs)/dashboard.tsx)
Lihat bagian 6.3: header merah tua berisi sapaan dan pencarian; banner putih terpisah; kategori kerusakan; laporan terbaru
Detail Ruangan (detail-ruangan.tsx)
Informasi ruangan dalam Card (gedung, kapasitas, status) dengan ikon di tiap baris; tombol "Laporkan Kendala di Ruangan Ini" sebagai Button primary di bawah
Detail Lokasi (detail-lokasi.tsx)
Daftar lokasi dalam Card seragam; baris berikon, tanpa teks ganda; galat jaringan memakai Banner dan tombol "Coba Lagi"
Form Laporan (laporan-kerusakan.tsx)
Field gedung, ruangan, jenis kerusakan, keparahan, deskripsi dalam satu Card dengan jarak 16 px; jenis kerusakan dan keparahan sebagai chip pilihan; foto dapat dipilih dari galeri sistem atau diambil dengan kamera, dokumen dipilih melalui file picker sistem; akses diberikan hanya ke berkas terpilih tanpa izin penyimpanan luas; tombol Kirim Laporan menempel di bawah layar; setelah tersimpan, Riwayat menjadi layar berikutnya dan tombol Kembali menuju Dashboard
Kamera ((tabs)/kamera.tsx)
Pratinjau layar penuh; tombol rana putih besar di tengah bawah; tombol ganti kamera dan flash berikon; layar izin dengan ikon kamera, penjelasan satu kalimat, dan dua tombol (Izinkan, Buka Pengaturan); preview dengan tombol "Ulangi" (Secondary) dan "Gunakan Foto" (Primary)
Profil ((tabs)/profil.tsx)
Lihat bagian 6.2: kartu profil, menu Riwayat Pelaporan dan Lacak Pelaporan, tombol Keluar di bagian bawah
Bilah bawah
Lihat bagian 6.3: Dashboard (kiri), Kamera (tengah, menonjol), Profil (kanan); menu aktif berbentuk pil
7. Konten, Bahasa, dan Aksesibilitas
Aturan penulisan
• Seluruh teks Bahasa Indonesia baku dan ringkas; huruf kapital hanya di awal kalimat dan nama gedung.
• Tanpa emoji, tanpa tanda seru berulang, tanpa singkatan tidak baku.
• Tombol berupa kata kerja: "Kirim Laporan", "Ambil Foto", "Pilih Dokumen".
• Pesan galat menyebut penyebab dan langkah berikutnya, mis. "Koneksi terputus. Periksa internet Anda lalu coba lagi."
• Istilah seragam: "laporan", "ruangan", "gedung", "jenis kerusakan".
Aksesibilitas
Aspek
Syarat
Kontras
Teks biasa minimal 4,5:1; teks besar dan ikon minimal 3:1
Area sentuh
Minimal 44 x 44 px, termasuk ikon di bilah bawah
Label
Semua ikon tanpa teks punya accessibilityLabel; tombol punya accessibilityRole="button"
Status
Warna tidak menjadi satu-satunya penanda; status selalu disertai teks atau ikon
Ukuran huruf
Mengikuti pengaturan sistem hingga 130% tanpa teks terpotong
Fokus
Urutan fokus mengikuti urutan baca; keyboard tidak menutupi tombol kirim
Kebutuhan non-fungsional: waktu muat layar tidak lebih lambat dari sebelum redesain; huruf dimuat sekali saat awal dengan splash screen; ukuran aplikasi bertambah tidak lebih dari 1 MB.
8. Kriteria Penerimaan, Risiko, dan Tahapan
Kriteria penerimaan
No
Pemeriksaan
Hasil yang diharapkan
1
Cari kode hex dan fontSize di luar src/theme/
Tidak ada
2
Cari emoji dan simbol teks sebagai ikon di seluruh src
Tidak ada
3
Buka 9 layar di Android dan iOS
Huruf Plus Jakarta Sans, palet merah, dan komponen sama di keduanya
4
Periksa kontras teks dan tombol dengan alat pemeriksa kontras
Minimal 4,5:1
5
Atur ukuran huruf sistem ke 130%
Tidak ada teks terpotong atau tumpang tindih
6
Jalankan alur login, lapor, foto, unggah dokumen, keluar
Semua berfungsi seperti sebelum redesain
7
Buka layar tanpa data dan tanpa koneksi
EmptyState atau Banner galat tampil, bukan layar kosong
Risiko
Risiko
Mitigasi
Huruf gagal dimuat
Tampilkan huruf sistem sebagai cadangan; jangan menahan aplikasi
Perubahan gaya merusak layar lain
Migrasi per layar dan uji tiap layar sebelum lanjut
Merah terlalu dominan
Merah hanya untuk header, aksi utama, dan tab aktif
Tabrakan dengan PRD fitur kamera
Redesain dikerjakan setelah atau bersamaan dengan bilah bawah, memakai komponen yang sama
Tahapan
1.  Pasang expo-font, @expo-google-fonts/plus-jakarta-sans, dan ikon; buat file tema di src/theme/.
2.  Bangun komponen bersama di src/components/ui/.
3.  Migrasi Login (dua peran, bagian 6.1) dan Daftar; siapkan tabel profiles dan ilustrasi.
4.  Migrasi Dashboard, Detail Ruangan, dan Detail Lokasi.
5.  Migrasi Form Laporan, Kamera, dan bilah bawah; bangun Profil, Riwayat, Lacak, dan Detail Laporan beserta kolom status.
6.  Bersihkan UIstyles.ts, hapus gaya lama, jalankan 7 pemeriksaan di atas, dan perbaiki temuan.