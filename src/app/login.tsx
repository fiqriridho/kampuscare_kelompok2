import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { authService, formatAuthError } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { TextField } from "../components/ui/TextField";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Banner } from "../components/ui/Banner";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

export default function Login() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { isReady, storageError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isWide = width >= 768;

  const handleLogin = async () => {
    if (isSubmitting) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return setError("Email wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return setError("Format email tidak valid.");
    if (!password) return setError("Password wajib diisi.");

    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await authService.signIn(normalizedEmail, password);
      setPassword("");
      router.replace("/(tabs)/dashboard");
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Masukkan email yang valid sebelum memulihkan password.");
      return;
    }
    setError("");
    setSuccess("");
    try {
      await authService.resetPassword(normalizedEmail);
      setSuccess("Tautan pemulihan password telah dikirim ke email Anda.");
    } catch (err) {
      setError(formatAuthError(err));
    }
  };

  const Hero = (
    <View
      style={{
        minHeight: isWide ? 560 : Math.min(240, height * 0.3),
        width: isWide ? "44%" : "100%",
        borderBottomLeftRadius: isWide ? 28 : 28,
        borderBottomRightRadius: isWide ? 28 : 28,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: isWide ? spacing.xl : spacing.base,
        justifyContent: "space-between",
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary600,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <View style={{ width: isWide ? 44 : 40, height: isWide ? 44 : 40, borderRadius: 22, backgroundColor: colors.primary800, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="business-outline" size={isWide ? 24 : 22} color={colors.surface} />
        </View>
        <Text style={[typography.label, { color: colors.textStrong }]}>KampusCare</Text>
      </View>

      <View>
        <View style={{ alignSelf: "center", width: isWide ? 120 : 88, height: isWide ? 120 : 88, borderRadius: 60, backgroundColor: colors.primary100, alignItems: "center", justifyContent: "center", marginBottom: isWide ? spacing.base : spacing.sm }}>
          <View style={{ width: isWide ? 72 : 56, height: isWide ? 72 : 56, borderRadius: 36, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="construct-outline" size={isWide ? 38 : 30} color={colors.primary800} />
          </View>
        </View>
        <Text style={[isWide ? typography.display : typography.title, { color: colors.textStrong, lineHeight: isWide ? 34 : 30 }]} maxFontSizeMultiplier={1.3}>
          Lapor kerusakan kampus, lebih cepat.
        </Text>
        <Text style={[typography.body, { color: colors.textBody, marginTop: spacing.sm }]}>
          Foto, tulis, kirim. Tim pemeliharaan langsung menerimanya.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : Platform.OS === "android"
              ? "height"
              : undefined
        }
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: isWide ? spacing.xxl : 0,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={{
            width: "100%",
            maxWidth: 980,
            minHeight: isWide ? 560 : undefined,
            alignSelf: "center",
            marginTop: isWide ? 0 : spacing.md,
            padding: isWide ? spacing.sm : 0,
            borderRadius: spacing.radiusHero,
            flexDirection: isWide ? "row" : "column",
            alignItems: "stretch",
            elevation: isWide ? 2 : 0,
            shadowOpacity: isWide ? 0.06 : 0,
          }}>
            {Hero}
            <View style={{ width: isWide ? "56%" : "100%", justifyContent: "center", padding: isWide ? spacing.xxl : spacing.base }}>
              <Text style={[typography.title, { color: colors.textStrong }]} maxFontSizeMultiplier={1.3}>Selamat Datang</Text>
              <Text style={[typography.body, { color: colors.textBody, marginTop: spacing.xs, marginBottom: isWide ? spacing.lg : spacing.md }]}>Silakan masuk ke akun Anda</Text>

              <TextField
                label="Email"
                placeholder="Alamat email"
                value={email}
                onChangeText={(value) => { setEmail(value); setError(""); setSuccess(""); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                editable={!isSubmitting}
              />
              <TextField
                label="Password"
                placeholder="Password"
                value={password}
                onChangeText={(value) => { setPassword(value); setError(""); setSuccess(""); }}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
                editable={!isSubmitting}
                password
              />

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void handleResetPassword()}
                style={{ alignSelf: "flex-end", minHeight: 44, justifyContent: "center", marginTop: -spacing.sm, marginBottom: spacing.sm }}
              >
                <Text style={[typography.caption, { color: colors.primary600 }]}>Lupa password</Text>
              </TouchableOpacity>

              {error ? <Banner variant="error" message={error} /> : null}
              {storageError ? <Banner variant="error" message={storageError} /> : null}
              {success ? <Banner variant="success" message={success} /> : null}

              <Button
                label="Masuk"
                onPress={() => void handleLogin()}
                disabled={!isReady || Boolean(storageError) || isSubmitting}
                loading={isSubmitting}
              />

              <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.xs, marginTop: spacing.lg }}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>Belum punya akun?</Text>
                <TouchableOpacity onPress={() => router.push("/signup")} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center" }}>
                  <Text style={[typography.label, { color: colors.primary600 }]}>Daftar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
