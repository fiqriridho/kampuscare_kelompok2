import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { authService, formatAuthError } from "../services/authService";
import { Card } from "../components/ui/Card";
import { TextField } from "../components/ui/TextField";
import { Button } from "../components/ui/Button";
import { Banner } from "../components/ui/Banner";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

export default function Signup() {
  const router = useRouter();
  const { isReady, storageError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordStrength = password.length >= 10 ? "Kuat" : password.length >= 6 ? "Cukup" : password ? "Lemah" : "";

  const handleSignup = async () => {
    if (isSubmitting) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return setError("Email wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return setError("Format email tidak valid.");
    if (password.length < 6) return setError("Password minimal 6 karakter.");
    if (password !== confirmPassword) return setError("Konfirmasi password tidak sama.");

    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await authService.signUp(normalizedEmail, password);
      setPassword("");
      setConfirmPassword("");
      setSuccess("Akun berhasil dibuat. Silakan login untuk melanjutkan.");
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.screen }} keyboardShouldPersistTaps="handled">
          <Card style={{ width: "100%", maxWidth: 440, alignSelf: "center", padding: spacing.xl }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.primary800, alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: spacing.base }}>
              <Ionicons name="person-add-outline" size={28} color={colors.surface} />
            </View>
            <Text style={[typography.title, { color: colors.textStrong, textAlign: "center" }]} maxFontSizeMultiplier={1.3}>Buat Akun</Text>
            <Text style={[typography.body, { color: colors.textBody, textAlign: "center", marginTop: spacing.sm, marginBottom: spacing.lg }]}>Daftar untuk mulai menggunakan KampusCare</Text>

            <TextField label="Email" placeholder="nama@email.com" value={email} onChangeText={(value) => { setEmail(value); setError(""); setSuccess(""); }} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" editable={!isSubmitting} />
            <TextField label="Password" placeholder="Minimal 6 karakter" value={password} onChangeText={(value) => { setPassword(value); setError(""); }} password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" editable={!isSubmitting} />
            {passwordStrength ? (
              <Text style={[typography.caption, { color: passwordStrength === "Lemah" ? colors.errorText : passwordStrength === "Cukup" ? colors.warningText : colors.successText, marginTop: -spacing.sm, marginBottom: spacing.base }]}>
                Kekuatannya: {passwordStrength}
              </Text>
            ) : null}
            <TextField label="Konfirmasi Password" placeholder="Ulangi password" value={confirmPassword} onChangeText={(value) => { setConfirmPassword(value); setError(""); }} password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" editable={!isSubmitting} onSubmitEditing={() => void handleSignup()} />

            {error ? <Banner variant="error" message={error} /> : null}
            {storageError ? <Banner variant="error" message={storageError} /> : null}
            {success ? <Banner variant="success" message={success} /> : null}

            {success ? (
              <Button label="Kembali ke Login" onPress={() => router.replace("/login")} icon="log-in-outline" />
            ) : (
              <Button label="Daftar" onPress={() => void handleSignup()} disabled={!isReady || Boolean(storageError) || isSubmitting} loading={isSubmitting} />
            )}

            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.xs, marginTop: spacing.lg }}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Sudah punya akun?</Text>
              <TouchableOpacity onPress={() => router.replace("/login")} accessibilityRole="button"><Text style={[typography.label, { color: colors.primary600 }]}>Masuk</Text></TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
