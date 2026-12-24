import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { supabase } from "../lib/supabase";
import {
  NEW_REPORT_CHANNEL_ID,
  REPORT_STATUS_CHANNEL_ID,
} from "./localNotificationService";

export const PUSH_CHANNEL_ID = "kampuscare-push";
const EXPO_PUSH_SEND_URL = "https://exp.host/--/api/v2/push/send";
const EXPO_PUSH_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;
const CHUNK_SIZE = 100;

// Token registered for the signed-in user on this device; removed on sign-out.
let registeredPushToken: string | null = null;

const STATUS_LABELS: Record<string, string> = {
  dikirim: "telah dikirim",
  diterima: "telah diterima",
  diproses: "sedang diproses",
  selesai: "telah selesai",
  ditolak: "ditolak",
};

export type PushRegistrationResult = {
  token: string | null;
  projectId: string | null;
  error: string | null;
};

export type PushSendPayload = {
  to: string;
  title: string;
  body: string;
  channelId?: string;
  data?: Record<string, unknown>;
};

export type PushSendResult = {
  ok: boolean;
  status: number;
  responseText: string;
  ticketId?: string;
  error?: string;
};

type ExpoPushTicket = {
  id?: string;
  status?: "ok" | "error";
  message?: string;
  details?: { error?: string };
};

export function isValidExpoPushToken(token: unknown): token is string {
  return typeof token === "string" && EXPO_PUSH_TOKEN_REGEX.test(token.trim());
}

export function getEasProjectId(): string | null {
  const fromExtra = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof fromExtra === "string" && fromExtra.trim()) {
    return fromExtra.trim();
  }
  const fromEas = Constants.easConfig?.projectId;
  if (typeof fromEas === "string" && fromEas.trim()) {
    return fromEas.trim();
  }
  return null;
}

export async function ensurePushChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  const channels = [
    {
      id: PUSH_CHANNEL_ID,
      name: "Notifikasi Push KampusCare",
      importance: AndroidImportance.MAX,
    },
    {
      id: NEW_REPORT_CHANNEL_ID,
      name: "Laporan Baru Masuk",
      importance: AndroidImportance.MAX,
    },
    {
      id: REPORT_STATUS_CHANNEL_ID,
      name: "Status Laporan",
      importance: AndroidImportance.MAX,
    },
  ];

  for (const channel of channels) {
    try {
      await Notifications.setNotificationChannelAsync(channel.id, {
        name: channel.name,
        importance: channel.importance,
      });
    } catch {
      // Skip channel registration if unsupported in current runtime (e.g. Expo Go).
    }
  }
}

export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === "web") {
    return {
      token: null,
      projectId: getEasProjectId(),
      error: "Expo Push Token hanya tersedia di perangkat fisik Android/iOS.",
    };
  }

  if (!Device.isDevice) {
    return {
      token: null,
      projectId: getEasProjectId(),
      error: "Gunakan perangkat fisik untuk mendaftarkan Expo Push Token.",
    };
  }

  try {
    await ensurePushChannel();

    const current = await Notifications.getPermissionsAsync();
    let finalStatus = current.status;
    if (finalStatus !== "granted") {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== "granted") {
      return {
        token: null,
        projectId: getEasProjectId(),
        error: "Izin notifikasi belum diberikan.",
      };
    }

    const projectId = getEasProjectId();
    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return {
      token: tokenResponse.data,
      projectId,
      error: null,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil Expo Push Token.";
    return {
      token: null,
      projectId: getEasProjectId(),
      error: message,
    };
  }
}

export async function savePushTokenToSupabase(
  userId: string,
  expoPushToken: string
): Promise<{ ok: boolean; error: string | null }> {
  if (!userId || !expoPushToken) {
    return { ok: false, error: "User ID atau push token kosong." };
  }

  const platform =
    Platform.OS === "android" || Platform.OS === "ios" || Platform.OS === "web"
      ? Platform.OS
      : "unknown";

  const { error } = await supabase.rpc("register_push_token", {
    p_token: expoPushToken,
    p_platform: platform,
    p_device_name: Device.deviceName ?? Device.modelName ?? null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  registeredPushToken = expoPushToken;
  return { ok: true, error: null };
}

export async function unregisterCurrentPushToken(): Promise<void> {
  const token = registeredPushToken;
  if (!token) return;
  const result = await removePushTokenFromSupabase(token);
  if (result.ok) registeredPushToken = null;
}

export async function removePushTokenFromSupabase(
  expoPushToken: string
): Promise<{ ok: boolean; error: string | null }> {
  if (!expoPushToken) return { ok: false, error: "Push token kosong." };

  const { error } = await supabase
    .from("push_tokens")
    .delete()
    .eq("expo_push_token", expoPushToken);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null };
}

async function deleteInvalidTokens(tokens: string[]): Promise<void> {
  if (tokens.length === 0) return;
  try {
    await supabase.rpc("delete_invalid_push_tokens", { tokens });
  } catch {
    // Non-critical cleanup.
  }
}

export async function sendPushNotifications(
  messages: PushSendPayload[]
): Promise<void> {
  const validMessages = messages.filter((msg) => isValidExpoPushToken(msg?.to));
  if (validMessages.length === 0) return;

  const invalidTokens: string[] = [];

  for (let i = 0; i < validMessages.length; i += CHUNK_SIZE) {
    const chunk = validMessages.slice(i, i + CHUNK_SIZE);
    try {
      const response = await fetch(EXPO_PUSH_SEND_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          chunk.map((item) => ({
            to: item.to.trim(),
            sound: "default",
            title: item.title,
            body: item.body,
            channelId: item.channelId ?? PUSH_CHANNEL_ID,
            data: item.data ?? { screen: "/lacak-pelaporan" },
          }))
        ),
      });

      const payload = (await response.json().catch(() => null)) as {
        data?: ExpoPushTicket[];
      } | null;

      if (!response.ok) continue;

      const tickets = Array.isArray(payload?.data) ? payload.data : [];
      tickets.forEach((ticket, index) => {
        if (
          ticket?.status === "error" &&
          ticket.details?.error === "DeviceNotRegistered"
        ) {
          invalidTokens.push(chunk[index].to);
        }
      });
    } catch {
      // Non-critical network error.
    }
  }

  await deleteInvalidTokens(invalidTokens);
}

export async function notifyAdminsOfNewReport(report: {
  id: string;
  location?: string | null;
  ticket_code?: string | null;
}): Promise<void> {
  if (!report?.id) return;

  try {
    const { data, error } = await supabase.rpc("get_admin_push_tokens");
    if (error || !Array.isArray(data)) return;

    const tokens = data
      .map((row: { expo_push_token?: string }) => row.expo_push_token)
      .filter(isValidExpoPushToken);
    if (tokens.length === 0) return;

    const ticket = report.ticket_code ? `${report.ticket_code} · ` : "";
    const body = `${ticket}${report.location || "Ada laporan kerusakan baru yang perlu ditinjau."}`;

    await sendPushNotifications(
      tokens.map((token) => ({
        to: token,
        title: "Laporan Baru Masuk",
        body,
        channelId: NEW_REPORT_CHANNEL_ID,
        data: {
          screen: "/detail-laporan",
          id: String(report.id),
        },
      }))
    );
  } catch {
    // Fire-and-forget: never break report submission.
  }
}

export async function notifyReporterOfStatusChange(
  report: {
    id: string;
    user_id: string;
    location?: string | null;
    ticket_code?: string | null;
  },
  newStatus: string
): Promise<void> {
  if (!report?.id || !report?.user_id) return;

  try {
    const { data, error } = await supabase.rpc("get_user_push_tokens", {
      target_user_id: report.user_id,
    });
    if (error || !Array.isArray(data)) return;

    const tokens = data
      .map((row: { expo_push_token?: string }) => row.expo_push_token)
      .filter(isValidExpoPushToken);
    if (tokens.length === 0) return;

    const statusLabel = STATUS_LABELS[newStatus] ?? `diperbarui ke ${newStatus}`;
    const label = report.ticket_code || report.location || "Laporan Anda";

    await sendPushNotifications(
      tokens.map((token) => ({
        to: token,
        title: "Status Laporan Diperbarui",
        body: `${label} — ${statusLabel}.`,
        channelId: REPORT_STATUS_CHANNEL_ID,
        data: {
          screen: "/detail-laporan",
          id: String(report.id),
        },
      }))
    );
  } catch {
    // Fire-and-forget: never break status update.
  }
}

export async function sendRemotePushTest(
  payload: PushSendPayload
): Promise<PushSendResult> {
  const token = payload.to.trim();
  if (!token) {
    return {
      ok: false,
      status: 0,
      responseText: "",
      error: "Expo Push Token wajib diisi.",
    };
  }

  try {
    const response = await fetch(EXPO_PUSH_SEND_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: token,
        sound: "default",
        title: payload.title.trim() || "Uji Remote Push KampusCare",
        body:
          payload.body.trim() ||
          "Pesan pengujian dari Expo Push Service.",
        channelId: payload.channelId ?? PUSH_CHANNEL_ID,
        data: payload.data ?? { screen: "/lacak-pelaporan" },
      }),
    });

    const responseText = await response.text();
    let ticketId: string | undefined;
    try {
      const parsed = JSON.parse(responseText) as {
        data?: ExpoPushTicket;
      };
      ticketId = parsed.data?.id;
      if (parsed.data?.status === "error") {
        return {
          ok: false,
          status: response.status,
          responseText,
          error: parsed.data.message ?? "Expo Push mengembalikan error.",
        };
      }
    } catch {
      // Keep raw responseText if JSON parsing fails.
    }

    return {
      ok: response.ok,
      status: response.status,
      responseText,
      ticketId,
      error: response.ok ? undefined : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      responseText: "",
      error:
        error instanceof Error
          ? error.message
          : "Gagal menghubungi server Expo Push.",
    };
  }
}
