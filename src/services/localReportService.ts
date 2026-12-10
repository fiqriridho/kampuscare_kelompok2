import { Platform } from "react-native";
import type { ReportDocument } from "../context/ReportDraftContext";
import type { FacilityReportRow } from "./reportService";

const WEB_DATABASE_NAME = "kampuscare-local-reports";
const WEB_DATABASE_VERSION = 1;
const WEB_REPORTS_STORE = "reports";
const NATIVE_STORAGE_DIRECTORY = "KampusCare";
const NATIVE_HISTORY_FILE = "riwayat-laporan.json";
const MAX_PHOTOS = 3;

export type SaveLocalReportInput = {
  building: string;
  room: string;
  damageType: string;
  severity: string;
  description: string;
  photoUris: string[];
  document: ReportDocument | null;
  userId: string;
};

const createReportId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const createTicketCode = (id: string) =>
  `KC-${id.replace(/-/g, "").slice(-8).toUpperCase()}`;

const normalizeLocalReport = (report: FacilityReportRow): FacilityReportRow => ({
  ...report,
  photo_urls:
    Platform.OS === "web"
      ? report.photo_urls
      : report.photo_urls.filter((uri) => !uri.startsWith("data:")),
  status: report.status ?? "dikirim",
  ticket_code: report.ticket_code ?? createTicketCode(report.id),
});

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isLocalReport = (value: unknown): value is FacilityReportRow => {
  if (typeof value !== "object" || value === null) return false;
  const report = value as Record<string, unknown>;
  return (
    typeof report.id === "string" &&
    typeof report.location === "string" &&
    typeof report.description === "string" &&
    (typeof report.building === "string" || report.building === null) &&
    (typeof report.room === "string" || report.room === null) &&
    (typeof report.damage_type === "string" || report.damage_type === null) &&
    (typeof report.severity === "string" || report.severity === null) &&
    isStringArray(report.photo_urls) &&
    (typeof report.document_url === "string" || report.document_url === null) &&
    (typeof report.document_name === "string" || report.document_name === null) &&
    (typeof report.document_size === "number" || report.document_size === null) &&
    typeof report.user_id === "string" &&
    typeof report.created_at === "string"
  );
};

const parseReports = (value: unknown): FacilityReportRow[] => {
  if (!Array.isArray(value)) {
    throw new Error("Riwayat laporan lokal memiliki format yang tidak valid.");
  }
  const reports: FacilityReportRow[] = [];
  for (const item of value) {
    if (!isLocalReport(item)) {
      throw new Error("Data riwayat laporan lokal tidak dapat dibaca.");
    }
    reports.push(item);
  }
  return reports;
};

const readUriAsDataUrl = async (uri: string): Promise<string> => {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error("Lampiran tidak dapat disimpan di perangkat.");
  }
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(reader.error ?? new Error("Lampiran tidak dapat dibaca."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Format lampiran lokal tidak valid."));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(blob);
  });
};

const openWebDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Penyimpanan lokal browser tidak tersedia."));
      return;
    }
    const request = indexedDB.open(WEB_DATABASE_NAME, WEB_DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(WEB_REPORTS_STORE)) {
        request.result.createObjectStore(WEB_REPORTS_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Riwayat lokal gagal dibuka."));
    request.onblocked = () =>
      reject(new Error("Tutup tab KampusCare lain lalu coba kembali."));
  });

const getWebReports = async (): Promise<FacilityReportRow[]> => {
  const database = await openWebDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(WEB_REPORTS_STORE, "readonly");
    const request = transaction.objectStore(WEB_REPORTS_STORE).getAll();
    request.onsuccess = () => {
      try {
        resolve(parseReports(request.result as unknown));
      } catch (error) {
        reject(error);
      } finally {
        database.close();
      }
    };
    request.onerror = () => {
      database.close();
      reject(request.error ?? new Error("Riwayat lokal gagal dimuat."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Riwayat lokal gagal dimuat."));
    };
  });
};

const saveWebReport = async (report: FacilityReportRow): Promise<void> => {
  const database = await openWebDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(WEB_REPORTS_STORE, "readwrite");
    transaction.objectStore(WEB_REPORTS_STORE).add(report);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Laporan gagal disimpan lokal."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Laporan gagal disimpan lokal."));
    };
  });
};

const getNativeReports = async (): Promise<FacilityReportRow[]> => {
  const { Directory, File, Paths } = await import("expo-file-system");
  const rootDirectory = new Directory(Paths.document, NATIVE_STORAGE_DIRECTORY);
  if (!rootDirectory.exists) return [];

  const historyFile = new File(rootDirectory, NATIVE_HISTORY_FILE);
  if (!historyFile.exists) return [];

  const contents = await historyFile.text();
  let storedReports: unknown;
  try {
    storedReports = JSON.parse(contents);
  } catch {
    throw new Error("Riwayat laporan lokal rusak dan tidak dapat dibaca.");
  }
  return parseReports(storedReports);
};

const writeNativeReports = async (
  reports: FacilityReportRow[]
): Promise<void> => {
  const { Directory, File, Paths } = await import("expo-file-system");
  const rootDirectory = new Directory(Paths.document, NATIVE_STORAGE_DIRECTORY);
  rootDirectory.create({ intermediates: true, idempotent: true });

  const historyFile = new File(rootDirectory, NATIVE_HISTORY_FILE);
  const temporaryFile = new File(rootDirectory, `${NATIVE_HISTORY_FILE}.tmp`);
  temporaryFile.create({ intermediates: true, overwrite: true });
  await temporaryFile.write(JSON.stringify(reports));
  await temporaryFile.move(historyFile, { overwrite: true });
};

const saveNativeReport = async (
  input: SaveLocalReportInput,
  id: string
): Promise<FacilityReportRow> => {
  const { Directory, File, Paths } = await import("expo-file-system");
  const rootDirectory = new Directory(Paths.document, NATIVE_STORAGE_DIRECTORY);
  const reportDirectory = new Directory(rootDirectory, "lampiran", id);

  try {
    reportDirectory.create({ intermediates: true, idempotent: true });
    const photoUrls: string[] = [];
    for (const [index, uri] of input.photoUris.entries()) {
      if (uri.startsWith("data:")) {
        throw new Error(
          "Format foto harus berupa URI file lokal, bukan string base64."
        );
      }
      if (uri.startsWith(Paths.document.uri)) {
        photoUrls.push(uri);
        continue;
      }
      const photoFile = new File(uri);
      const destination = new File(reportDirectory, `foto-${index + 1}.jpg`);
      await photoFile.copy(destination);
      photoUrls.push(destination.uri);
    }

    let documentUrl: string | null = null;
    if (input.document) {
      const extension =
        input.document.name
          .split(".")
          .pop()
          ?.toLowerCase()
          .replace(/[^a-z0-9]/g, "")
          .slice(0, 8) || "bin";
      const destination = new File(reportDirectory, `dokumen.${extension}`);
      await new File(input.document.uri).copy(destination);
      documentUrl = destination.uri;
    }

    const report: FacilityReportRow = {
      id,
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
      created_at: new Date().toISOString(),
      status: "dikirim",
      ticket_code: createTicketCode(id),
    };
    const existingReports = await getNativeReports();
    await writeNativeReports([...existingReports, report]);
    return report;
  } catch (error) {
    if (reportDirectory.exists) {
      try {
        reportDirectory.delete();
      } catch (cleanupError) {
        const message =
          error instanceof Error ? error.message : "Penyimpanan laporan gagal.";
        const cleanupMessage =
          cleanupError instanceof Error
            ? cleanupError.message
            : "Lampiran sementara tidak dapat dibersihkan.";
        throw new Error(`${message} ${cleanupMessage}`);
      }
    }
    throw error;
  }
};

const saveWebReportForUser = async (
  input: SaveLocalReportInput,
  id: string
): Promise<FacilityReportRow> => {
  const photoUrls = await Promise.all(input.photoUris.map(readUriAsDataUrl));
  const documentUrl = input.document
    ? await readUriAsDataUrl(input.document.uri)
    : null;
  const report: FacilityReportRow = {
    id,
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
    created_at: new Date().toISOString(),
    status: "dikirim",
    ticket_code: createTicketCode(id),
  };
  await saveWebReport(report);
  return report;
};

export const localReportService = {
  async saveReport(input: SaveLocalReportInput): Promise<FacilityReportRow> {
    if (!input.userId) {
      throw new Error("Sesi login berakhir. Silakan login kembali.");
    }
    if (input.photoUris.length !== MAX_PHOTOS) {
      throw new Error(`Lampirkan tepat ${MAX_PHOTOS} foto bukti kerusakan.`);
    }

    const id = createReportId();
    return Platform.OS === "web"
      ? saveWebReportForUser(input, id)
      : saveNativeReport(input, id);
  },

  async getUserReportHistory(
    userId: string
  ): Promise<{ reports: FacilityReportRow[]; count: number }> {
    const allReports =
      Platform.OS === "web" ? await getWebReports() : await getNativeReports();
    const reports = allReports
      .filter((report) => report.user_id === userId)
      .sort(
        (left, right) =>
          Date.parse(right.created_at) - Date.parse(left.created_at)
      )
      .map(normalizeLocalReport);
    return {
      reports: reports.slice(0, 20),
      count: reports.length,
    };
  },

  async getUserReportById(
    reportId: string,
    userId: string
  ): Promise<FacilityReportRow | null> {
    const allReports =
      Platform.OS === "web" ? await getWebReports() : await getNativeReports();
    const report = allReports.find(
        (report) => report.id === reportId && report.user_id === userId
      ) ?? null;
    return report ? normalizeLocalReport(report) : null;
  },
};
