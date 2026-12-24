import { Platform } from "react-native";
import { File as ExpoFile } from "expo-file-system";
import { supabase } from "../lib/supabase";

export const CLOUD_TABLE_NAME = "facility_reports";
export const ATTACHMENTS_BUCKET = "report-attachments";

export type ReportStatus =
  | "dikirim"
  | "diterima"
  | "diproses"
  | "selesai"
  | "ditolak";

export interface FacilityReportRow {
  id: string;
  location: string;
  description: string;
  building: string | null;
  room: string | null;
  damage_type: string | null;
  severity: string | null;
  photo_urls: string[];
  document_url: string | null;
  document_name: string | null;
  document_size: number | null;
  user_id: string | null;
  created_at: string;
  status?: ReportStatus;
  ticket_code?: string;
  status_note?: string | null;
}

export interface ReportStatusHistoryRow {
  id: string;
  report_id: string;
  status: ReportStatus;
  note: string | null;
  changed_by: string | null;
  created_at: string;
}

export type CreateReportInput = {
  building: string;
  room: string;
  damageType: string;
  severity: string;
  description: string;
  photoUris: string[];
  document: {
    uri: string;
    name: string;
    mimeType: string;
    size: number;
  } | null;
  userId: string;
};

const REPORT_COLUMNS =
  "id, location, description, building, room, damage_type, severity, photo_urls, document_url, document_name, document_size, user_id, created_at, status, ticket_code, status_note";

const createUploadToken = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const getFileBytes = async (uri: string): Promise<ArrayBuffer> => {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    if (!response.ok) throw new Error("Lampiran tidak dapat dibaca.");
    return response.arrayBuffer();
  }
  return new ExpoFile(uri).arrayBuffer();
};

const uploadAttachment = async (
  uri: string,
  path: string,
  contentType: string
) => {
  const fileBytes = await getFileBytes(uri);
  const { error } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .upload(path, fileBytes, { contentType, upsert: false });
  if (error) throw error;
  return path;
};

const cleanupUploadedAttachments = async (paths: string[]) => {
  if (paths.length === 0) return;
  const { error } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .remove(paths);
  if (error) throw error;
};

export function getReportErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : "Terjadi kesalahan saat mengakses data laporan.";
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("failed to fetch") ||
    normalizedMessage.includes("network request failed") ||
    normalizedMessage.includes("network error")
  ) {
    return "Tidak dapat terhubung ke Supabase. Periksa koneksi internet dan URL proyek pada file .env.";
  }

  if (
    normalizedMessage.includes("does not exist") ||
    normalizedMessage.includes("schema cache") ||
    (normalizedMessage.includes("could not find the") &&
      normalizedMessage.includes("column"))
  ) {
    return "Struktur database laporan belum siap. Jalankan migration terbaru dari folder supabase/migrations.";
  }

  return message;
}

export const reportService = {
  async createReport(input: CreateReportInput): Promise<FacilityReportRow> {
    if (!input.userId) {
      throw new Error("Sesi login berakhir. Silakan login kembali.");
    }

    const uploadToken = createUploadToken();
    const uploadedPaths: string[] = [];

    try {
      const photoUrls: string[] = [];
      for (const [index, uri] of input.photoUris.entries()) {
        const path = `${input.userId}/${uploadToken}/foto-${index + 1}.jpg`;
        photoUrls.push(await uploadAttachment(uri, path, "image/jpeg"));
        uploadedPaths.push(path);
      }

      let documentUrl: string | null = null;
      if (input.document) {
        const safeName = input.document.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${input.userId}/${uploadToken}/${safeName}`;
        documentUrl = await uploadAttachment(
          input.document.uri,
          path,
          input.document.mimeType
        );
        uploadedPaths.push(path);
      }

      const { data, error } = await supabase
        .from(CLOUD_TABLE_NAME)
        .insert({
          location: `${input.room.trim()} (${input.building.trim()})`,
          description: input.description.trim(),
          building: input.building.trim(),
          room: input.room.trim(),
          damage_type: input.damageType,
          severity: input.severity,
          photo_urls: photoUrls,
          document_url: documentUrl,
          document_name: input.document?.name ?? null,
          document_size: input.document?.size ?? null,
          user_id: input.userId,
        })
        .select(REPORT_COLUMNS)
        .single();

      if (error) throw error;
      return data as FacilityReportRow;
    } catch (error) {
      try {
        await cleanupUploadedAttachments(uploadedPaths);
      } catch (cleanupError) {
        const detail =
          cleanupError instanceof Error
            ? cleanupError.message
            : "Lampiran sementara tidak dapat dibersihkan.";
        const original =
          error instanceof Error ? error.message : "Laporan gagal dikirim.";
        throw new Error(`${original} ${detail}`);
      }
      throw error;
    }
  },

  async getReports(): Promise<FacilityReportRow[]> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) throw new Error(error.message);
    return (data ?? []) as FacilityReportRow[];
  },

  async getAllReports(): Promise<FacilityReportRow[]> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as FacilityReportRow[];
  },

  async getUserReports(userId: string): Promise<FacilityReportRow[]> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as FacilityReportRow[];
  },

  async getReportById(
    reportId: string,
    userId: string,
    isAdmin = false
  ): Promise<{ report: FacilityReportRow; history: ReportStatusHistoryRow[] } | null> {
    let query = supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .eq("id", reportId);

    if (!isAdmin) {
      query = query.eq("user_id", userId);
    }

    const { data: report, error: reportError } = await query.maybeSingle();

    if (reportError) throw new Error(reportError.message);
    if (!report) return null;

    const { data: history, error: historyError } = await supabase
      .from("report_status_history")
      .select("id, report_id, status, note, changed_by, created_at")
      .eq("report_id", reportId)
      .order("created_at", { ascending: true });

    if (historyError) throw new Error(historyError.message);
    return {
      report: report as FacilityReportRow,
      history: (history ?? []) as ReportStatusHistoryRow[],
    };
  },

  async updateReportStatus(
    reportId: string,
    status: ReportStatus,
    note?: string | null
  ): Promise<FacilityReportRow> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .update({
        status,
        status_note: note?.trim() ? note.trim() : null,
      })
      .eq("id", reportId)
      .select(REPORT_COLUMNS)
      .single();

    if (error) throw new Error(error.message);
    return data as FacilityReportRow;
  },

  async findByTicketCode(
    ticketCode: string,
    userId: string
  ): Promise<FacilityReportRow | null> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .eq("ticket_code", ticketCode.trim().toUpperCase())
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as FacilityReportRow | null;
  },

  async createSignedUrl(path: string): Promise<string> {
    if (/^https?:\/\//i.test(path)) return path;
    const { data, error } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrl(path, 60 * 60);
    if (error) throw error;
    return data.signedUrl;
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
