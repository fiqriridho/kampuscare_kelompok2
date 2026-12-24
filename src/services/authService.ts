import { supabase } from "../lib/supabase";

function getErrorDetails(error: unknown): { message: string; code?: string } {
  if (error instanceof Error) {
    return { message: error.message, code: "code" in error && typeof error.code === "string" ? error.code : undefined };
  }
  if (typeof error === "string") {
    return { message: error };
  }
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    const message = [record.message, record.error_description, record.details]
      .find((value): value is string => typeof value === "string" && value.length > 0);
    return {
      message: message ?? "",
      code: typeof record.code === "string" ? record.code : undefined,
    };
  }
  return { message: "" };
}

export function formatAuthError(error: unknown): string {
  const { message, code } = getErrorDetails(error);
  const msg = message.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Email atau password salah. Silakan periksa kembali.";
  }
  if (msg.includes("already registered")) {
    return "Email sudah terdaftar. Silakan gunakan email lain atau login.";
  }
  if (msg.includes("password should be at least 6 characters")) {
    return "Password minimal 6 karakter.";
  }
  if (msg.includes("email not confirmed")) {
    return "Email belum dikonfirmasi.";
  }
  if (msg.includes("network") || msg.includes("fetch")) {
    return "Koneksi ke server gagal. Periksa koneksi internet Anda.";
  }
  if (msg.includes("timeout") || msg.includes("waktu tunggu")) {
    return "Server tidak merespons. Periksa koneksi internet lalu coba lagi.";
  }
  if (message) {
    return `Autentikasi gagal: ${message}`;
  }
  if (code) {
    return `Autentikasi gagal (kode ${code}). Periksa konfigurasi Supabase lalu coba lagi.`;
  }
  return "Autentikasi gagal karena server tidak memberikan detail error. Periksa koneksi dan konfigurasi Supabase.";
}

export const authService = {
  async resetPassword(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
    if (error) throw error;
  },
  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      throw error;
    }

    if (!data.user) {
      throw new Error(
        "Registrasi belum dikonfirmasi oleh server. Akun belum dapat dipastikan tersimpan."
      );
    }

    if (
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new Error(
        "Email sudah terdaftar. Silakan gunakan email lain atau login."
      );
    }

    if (data.session) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw new Error(
          "Akun terdaftar, tetapi sesi registrasi tidak dapat ditutup. Silakan login kembali."
        );
      }
    }

    return {
      user: data.user,
      session: null,
    };
  },

  async signIn(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      throw error;
    }

    if (!data.session || !data.user) {
      throw new Error(
        "Login tidak dikonfirmasi oleh server. Silakan coba lagi."
      );
    }

    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }
  },
};
