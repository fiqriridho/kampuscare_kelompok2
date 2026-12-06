import { supabase } from "../lib/supabase";

export const CLOUD_TABLE_NAME = "facility_reports";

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
}

const REPORT_COLUMNS =
  "id, location, description, building, room, damage_type, severity, photo_urls, document_url, document_name, document_size, user_id, created_at";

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
    normalizedMessage.includes("could not find the") && normalizedMessage.includes("column")
  ) {
    return "Struktur database laporan belum siap. Jalankan migration terbaru dari folder supabase/migrations.";
  }

  return message;
}

export const reportService = {
  async getReports(): Promise<FacilityReportRow[]> {
    const { data, error } = await supabase
      .from(CLOUD_TABLE_NAME)
      .select(REPORT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as FacilityReportRow[];
  },
};