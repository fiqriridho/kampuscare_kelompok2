import { supabase } from "../lib/supabase";

/**
 * Ubah nama tabel ini sesuai dengan nama tabel di Supabase saat live coding
 * (misalnya: "missions", "notes", "feedbacks", atau "facility_reports").
 */
export const CLOUD_TABLE_NAME = "facility_reports";

/**
 * Interface baris tabel Supabase (tanpa `any`).
 * Sesuaikan properti di bawah ini dengan kolom tabel pada soal live coding.
 */
export interface FacilityReportRow {
  id: string;
  location: string;
  description: string;
  user_id: string | null;
  created_at: string;
}

export interface CreateFacilityReportInput {
  location: string;
  description: string;
  userId?: string | null;
}

export const reportService = {
  /**
   * Mengambil daftar data dari tabel Supabase (pola SELECT + ORDER).
   */
  async getReports(): Promise<FacilityReportRow[]> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select("id, location, description, user_id, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as FacilityReportRow[];
  },

  /**
   * Menyimpan baris baru ke tabel Supabase (pola INSERT + sanitasi .trim() + user_id).
   */
  async createReport(
    input: CreateFacilityReportInput
  ): Promise<FacilityReportRow> {
    const trimmedLocation = input.location.trim();
    const trimmedDescription = input.description.trim();

    if (!trimmedLocation || !trimmedDescription) {
      throw new Error("Lokasi dan deskripsi wajib diisi.");
    }

    let resolvedUserId = input.userId ?? null;
    if (!resolvedUserId) {
      const { data: userData } = await supabase.auth.getUser();
      resolvedUserId = userData.user?.id ?? null;
    }

    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .insert([
        {
          location: trimmedLocation,
          description: trimmedDescription,
          ...(resolvedUserId ? { user_id: resolvedUserId } : {}),
        },
      ])
      .select("id, location, description, user_id, created_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as FacilityReportRow;
  },
};

// Langkah 2 — Buat Tabel facility_reports

// Klik New Table, lalu isi:

// Kolom	Tipe	Keterangan
// id	uuid	Primary key, aktifkan Is Primary Key dan Default Value: gen_random_uuid()
// location	text	Lokasi/ruangan yang dilaporkan
// description	text	Deskripsi kendala
// user_id	uuid	Nullable — siapa yang melapor
// created_at	timestamptz	Default Value: now()

// Langkah 3 — Atur RLS (Row Level Security)

// Masuk ke Authentication → Policies → pilih tabel facility_reports.

// Buat 2 policy:

// Policy 1 — INSERT (siapa pun yang login bisa lapor):

// sql
// CREATE POLICY "Allow insert for authenticated users"
// ON facility_reports
// FOR INSERT
// TO authenticated
// WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

// Policy 2 — SELECT (semua data bisa dibaca yang login):

// sql
// CREATE POLICY "Allow select for authenticated users"
// ON facility_reports
// FOR SELECT
// TO authenticated
// USING (true);



// Jika soal live coding menyuruh **membuat tabel baru di Supabase yang inputnya 1 teks saja** (misalnya tabel `notes` dengan kolom `text` atau `message`), cukup lakukan 4 langkah singkat berikut tanpa membuat file dari nol:

// ### 1. Buat Tabel di Dashboard Supabase (1 Menit)

// 1. Buka **Table Editor → New Table**.
// 2. Isi nama tabel sesuai soal (misal: `notes`).
// 3. Pastikan kolomnya ada:
// * `id` (`uuid`, Primary Key, default `gen_random_uuid()` — sudah otomatis).
// * `created_at` (`timestamptz`, default `now()` — sudah otomatis).
// * Tambah 1 kolom baru sesuai soal, misal **`message`** dengan tipe **`text`**.


// 4. **Matikan centang Enable RLS** (kecuali soal secara khusus menyuruh pakai RLS), lalu klik **Save**.

// ---

// ### 2. Ganti Nama Tabel & Kolom di `src/services/reportService.ts`

// Buka `src/services/reportService.ts`, lalu sesuaikan 3 bagian ini saja:

// ```ts
// // 1. Ganti nama tabel
// export const CLOUD_TABLE_NAME = "notes";

// // 2. Sesuaikan nama kolom di interface
// export interface FacilityReportRow {
//   id: string;
//   message: string;
//   created_at: string;
// }

// export interface CreateFacilityReportInput {
//   message: string;
// }

// ```

// Lalu di fungsi `getReports()` dan `createReport()` di dalam file yang sama, ubah kolom yang dipilih/dimasukkan menjadi `message`:

// * Di `getReports()`: `.select("id, message, created_at").order("created_at", { ascending: false })`
// * Di `createReport()`: `.insert([{ message: input.message.trim() }])`

// ---

// ### 3. Sesuaikan Form Input di `src/app/laporan-kerusakan.tsx`

// Buka `src/app/laporan-kerusakan.tsx` (atau duplikat file ini jika soal minta route baru):

// * Cukup pakai **1 state** saja: `const [message, setMessage] = useState("");` (hapus atau abaikan input kedua).
// * Di `handleSubmit()`, panggil `await reportService.createReport({ message });`.
// * Sisakan **1 `TextInput**` saja di bagian JSX yang terhubung ke `value={message}` dan `onChangeText={setMessage}`.

// ---

// ### 4. Sesuaikan Tampilan List di `src/app/index.tsx`

// Cari bagian `FlatList` (`Laporan Fasilitas (Cloud)`) di `src/app/index.tsx`, lalu ubah bagian `renderItem` agar menampilkan `item.message`:

// ```tsx
// renderItem={({ item }) => (
//   <View style={styles.reportCard}>
//     <Text style={styles.reportTitle}>{item.message}</Text>
//   </View>
// )}

// ```

// Setelah keempat langkah ini disimpan, aplikasi sudah langsung bisa mengirim 1 teks ke tabel baru, memunculkan `Alert`, dan menampilkannya terurut dari yang paling baru di layar utama.