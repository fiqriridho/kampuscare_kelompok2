import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  useFocusEffect,
  useIsFocused,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { CameraView as CameraViewType } from "expo-camera";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useReportDraft } from "../../context/ReportDraftContext";
import { styles as globalStyles } from "../../style/UIstyles";
import { Banner } from "../../components/ui/Banner";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";
import { compressPhoto } from "../../services/photoService";

export default function KameraScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const isNativeMobile = Platform.OS === "android" || Platform.OS === "ios";
  const params = useLocalSearchParams<{ source?: string }>();
  const cameraRef = useRef<CameraViewType>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const { draft, updateDraft } = useReportDraft();
  const [cameraAvailable, setCameraAvailable] = useState<boolean | null>(
    Platform.OS === "web" ? null : true
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [flash, setFlash] = useState<"on" | "off" | "screen">("off");
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      return () => setCameraReady(false);
    }, [])
  );

  useEffect(() => {
    if (Platform.OS !== "web") return;
    let active = true;
    void CameraView.isAvailableAsync()
      .then((available) => {
        if (active) setCameraAvailable(available);
      })
      .catch(() => {
        if (active) setCameraAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRequestPermission = async () => {
    setError("");
    setIsRequestingPermission(true);
    try {
      await requestPermission();
    } catch (permissionError) {
      setError(
        permissionError instanceof Error
          ? permissionError.message
          : "Izin kamera tidak dapat diminta."
      );
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const handleOpenSettings = async () => {
    setError("");
    try {
      await Linking.openSettings();
    } catch {
      setError("Pengaturan perangkat tidak dapat dibuka.");
    }
  };

  const handleTakePicture = async () => {
    if (!cameraRef.current || !cameraReady || draft.photoUris.length >= 3) {
      return;
    }
    setError("");
    setIsCapturing(true);
    try {
      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });
      if (!picture?.uri) {
        throw new Error("Kamera tidak menghasilkan foto.");
      }
      const photoUri =
        Platform.OS === "web" && !picture.uri.startsWith("data:")
          ? `data:image/jpeg;base64,${picture.uri}`
          : picture.uri;
      setCapturedUri(
        await compressPhoto(photoUri, picture.width, picture.height)
      );
    } catch (captureError) {
      setError(
        captureError instanceof Error
          ? captureError.message
          : "Foto gagal diambil. Silakan coba lagi."
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSwitchCamera = () => {
    setCameraReady(false);
    setError("");
    setFlash("off");
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  const handleToggleFlash = () => {
    setFlash((current) => {
      if (facing === "front") {
        return current === "screen" ? "off" : "screen";
      }
      return current === "on" ? "off" : "on";
    });
  };

  const handleUsePhoto = () => {
    if (!capturedUri || draft.photoUris.length >= 3) {
      return;
    }
    updateDraft({ photoUris: [...draft.photoUris, capturedUri] });
    if (params.source === "form") {
      router.back();
    } else {
      router.push("/laporan-kerusakan");
    }
  };

  const renderButton = (
    label: string,
    onPress: () => void,
    secondary = false,
    disabled = false
  ) => (
    <TouchableOpacity
      style={[
        cameraStyles.button,
        secondary && cameraStyles.secondaryButton,
        disabled && cameraStyles.disabledButton,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Text
        style={[
          cameraStyles.buttonText,
          secondary && cameraStyles.secondaryButtonText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const captureControls = (
    <>
      {!isNativeMobile ? (
        <View style={cameraStyles.actions}>
          {renderButton(
            facing === "back" ? "Ganti ke Depan" : "Ganti ke Belakang",
            handleSwitchCamera,
            true,
            isCapturing
          )}
          {renderButton(
            flash === "off" ? "Flash Mati" : "Flash Aktif",
            handleToggleFlash,
            true,
            isCapturing
          )}
        </View>
      ) : null}
      <TouchableOpacity
        style={[
          cameraStyles.shutterButton,
          isNativeMobile && [
            cameraStyles.fullscreenShutter,
            { bottom: insets.bottom + 28 },
          ],
          (!cameraReady || !isFocused || isCapturing) &&
            cameraStyles.disabledButton,
        ]}
        onPress={() => void handleTakePicture()}
        disabled={!cameraReady || !isFocused || isCapturing}
        accessibilityRole="button"
        accessibilityLabel="Ambil foto"
        accessibilityState={{
          disabled: !cameraReady || !isFocused || isCapturing,
        }}
      >
        {isCapturing ? (
          <ActivityIndicator color={colors.surface} />
        ) : (
          <View style={cameraStyles.shutterInner} />
        )}
      </TouchableOpacity>
    </>
  );

  return (
    <SafeAreaView
      edges={[]}
      style={[
        globalStyles.container,
        isNativeMobile && cameraStyles.fullscreen,
      ]}
    >
      <StatusBar style={isNativeMobile ? "light" : "dark"} />
      <View
        style={[
          cameraStyles.content,
          isNativeMobile && cameraStyles.fullscreenContent,
        ]}
      >
        {params.source === "form" && !isNativeMobile ? (
          <TouchableOpacity
            style={cameraStyles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
          >
            <Text style={cameraStyles.backButtonText}>Kembali ke Formulir</Text>
          </TouchableOpacity>
        ) : null}
        <View
          style={[
            cameraStyles.header,
            isNativeMobile && cameraStyles.fullscreenHeader,
            isNativeMobile && { top: insets.top + spacing.sm },
          ]}
        >
          <View
            style={[
              isNativeMobile && cameraStyles.fullscreenHeaderLead,
            ]}
          >
            {isNativeMobile ? (
              <TouchableOpacity
                style={cameraStyles.fullscreenBackButton}
                onPress={() =>
                  params.source === "form"
                    ? router.back()
                    : router.replace("/(tabs)/dashboard")
                }
                accessibilityRole="button"
                accessibilityLabel="Kembali dari kamera"
              >
                <Ionicons name="chevron-back" size={24} color={colors.surface} />
              </TouchableOpacity>
            ) : null}
            <View style={isNativeMobile ? cameraStyles.fullscreenHeaderCopy : undefined}>
              <Text
                style={[
                  globalStyles.sectionTitle,
                  isNativeMobile && cameraStyles.fullscreenTitle,
                ]}
              >
                Kamera Kerusakan
              </Text>
              {!isNativeMobile ? (
                <Text style={cameraStyles.headerDescription}>
                  Satu foto sudah cukup. Maksimal 3 foto jika diperlukan.
                </Text>
              ) : null}
            </View>
          </View>
          <View
            style={[
              cameraStyles.photoCount,
              isNativeMobile && cameraStyles.fullscreenPhotoCount,
            ]}
          >
            <Text
              style={[
                cameraStyles.photoCountText,
                isNativeMobile && cameraStyles.fullscreenPhotoCountText,
              ]}
            >
              {draft.photoUris.length}/3 foto
            </Text>
          </View>
        </View>

        {cameraAvailable === null ? (
          <View style={cameraStyles.message}>
            <ActivityIndicator color={colors.primary800} />
            <Text style={cameraStyles.messageTitle}>Memeriksa kamera</Text>
            <Text style={cameraStyles.messageText}>Mohon tunggu sebentar.</Text>
          </View>
        ) : !cameraAvailable ? (
          <View style={cameraStyles.message}>
            <View style={cameraStyles.permissionIcon}>
              <Ionicons name="camera-outline" size={32} color={colors.primary800} />
            </View>
            <Text style={cameraStyles.messageTitle}>Kamera tidak tersedia</Text>
            <Text style={cameraStyles.messageText}>
              Gunakan perangkat yang memiliki kamera untuk mengambil foto bukti.
            </Text>
          </View>
        ) : permission === null ? (
          <View style={cameraStyles.message}>
            <ActivityIndicator color={colors.primary800} />
            <Text style={cameraStyles.messageTitle}>Memeriksa izin kamera</Text>
            <Text style={cameraStyles.messageText}>Mohon tunggu sebentar.</Text>
          </View>
        ) : !permission.granted ? (
          <View style={cameraStyles.message}>
            <View style={cameraStyles.permissionIcon}>
              <Ionicons name="camera-outline" size={32} color={colors.primary800} />
            </View>
            <Text style={cameraStyles.messageTitle}>Izinkan akses kamera</Text>
            <Text style={cameraStyles.messageText}>
              Kamera hanya digunakan untuk memotret bukti kerusakan fasilitas.
            </Text>
            {permission.canAskAgain ? (
              <View style={cameraStyles.permissionActions}>
                {renderButton(
                  isRequestingPermission ? "Meminta izin..." : "Izinkan Kamera",
                  () => void handleRequestPermission(),
                  false,
                  isRequestingPermission
                )}
              </View>
            ) : Platform.OS !== "web" ? (
              <>
                <Text style={cameraStyles.permissionHint}>
                  Izin sudah ditolak. Aktifkan kamera melalui pengaturan perangkat.
                </Text>
                <View style={cameraStyles.permissionActions}>
                  {renderButton(
                    "Buka Pengaturan",
                    () => void handleOpenSettings(),
                    false
                  )}
                </View>
              </>
            ) : (
              <Text style={cameraStyles.permissionHint}>
                Aktifkan izin kamera melalui pengaturan situs di browser, lalu muat ulang halaman.
              </Text>
            )}
          </View>
        ) : capturedUri ? (
          <View
            style={[
              cameraStyles.previewContainer,
              isNativeMobile && cameraStyles.fullscreenPreviewContainer,
            ]}
          >
            <Image
              source={{ uri: capturedUri }}
              style={[
                cameraStyles.preview,
                isNativeMobile && cameraStyles.fullscreenPreview,
              ]}
              resizeMode="contain"
              accessibilityLabel="Pratinjau foto kerusakan"
            />
            <View
              style={[
                cameraStyles.actions,
                isNativeMobile && [
                  cameraStyles.fullscreenPreviewActions,
                  { bottom: insets.bottom + spacing.lg },
                ],
              ]}
            >
              {renderButton("Ulangi", () => setCapturedUri(null), true)}
              {renderButton("Gunakan Foto", handleUsePhoto)}
            </View>
          </View>
        ) : draft.photoUris.length >= 3 ? (
          <View style={cameraStyles.message}>
            <Text style={cameraStyles.messageText}>
              Maksimal 3 foto sudah terlampir. Hapus foto di formulir untuk
              mengambil foto lain.
            </Text>
            {renderButton(
              "Kembali ke Formulir",
              () =>
                params.source === "form"
                  ? router.back()
                  : router.push("/laporan-kerusakan"),
              true
            )}
          </View>
        ) : (
          <>
            <View
              style={[
                cameraStyles.cameraFrame,
                isNativeMobile && cameraStyles.fullscreenCameraFrame,
              ]}
            >
              {isFocused ? (
                <CameraView
                  ref={cameraRef}
                  style={StyleSheet.absoluteFill}
                  facing={facing}
                  flash={flash}
                  active={Platform.OS === "ios" && isFocused}
                  onCameraReady={() => {
                    setError("");
                    setCameraReady(true);
                  }}
                  onMountError={(event) => {
                    setCameraReady(false);
                    setError(`${event.message} Coba beralih ke kamera lainnya.`);
                  }}
                />
              ) : (
                <View style={cameraStyles.cameraPaused}>
                  <Text style={cameraStyles.cameraPausedText}>
                    Kamera dijeda saat tab ini tidak aktif.
                  </Text>
                </View>
              )}
              <View
                pointerEvents="none"
                style={[
                  cameraStyles.cameraBadge,
                  isNativeMobile && [
                    cameraStyles.fullscreenCameraBadge,
                    { top: insets.top + 76 },
                  ],
                ]}
              >
                <Text style={cameraStyles.cameraBadgeText}>
                  {facing === "back" ? "KAMERA BELAKANG" : "KAMERA DEPAN"}
                </Text>
              </View>
              {isNativeMobile ? (
                <TouchableOpacity
                  style={[
                    cameraStyles.fullscreenSwitchButton,
                    { top: insets.top + 76 },
                  ]}
                  onPress={handleSwitchCamera}
                  disabled={!cameraReady || isCapturing}
                  accessibilityRole="button"
                  accessibilityLabel={
                    facing === "back"
                      ? "Ganti ke kamera depan"
                      : "Ganti ke kamera belakang"
                  }
                  accessibilityState={{
                    disabled: !cameraReady || isCapturing,
                  }}
                >
                  <Ionicons
                    name="camera-reverse-outline"
                    size={18}
                    color={colors.surface}
                  />
                  <Text style={cameraStyles.fullscreenSwitchText}>Ganti</Text>
                </TouchableOpacity>
              ) : null}
              {isFocused && !cameraReady && !error ? (
                <View pointerEvents="none" style={cameraStyles.cameraLoading}>
                  <ActivityIndicator color={colors.surface} />
                  <Text style={cameraStyles.cameraLoadingText}>
                    Menyiapkan kamera...
                  </Text>
                </View>
              ) : null}
              {isNativeMobile ? captureControls : null}
            </View>
            {!isNativeMobile ? captureControls : null}
          </>
        )}

        {error ? (
          <View
            style={
              isNativeMobile
                ? [
                    cameraStyles.fullscreenError,
                    { bottom: insets.bottom + 164 },
                  ]
                : undefined
            }
          >
            <Banner variant="error" message={error} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const cameraStyles = StyleSheet.create({
  fullscreen: {
    backgroundColor: colors.textStrong,
  },
  content: {
    flex: 1,
    padding: 16,
    gap: 14,
  },
  fullscreenContent: {
    padding: 0,
    gap: 0,
    backgroundColor: colors.textStrong,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  fullscreenHeader: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 3,
  },
  fullscreenHeaderLead: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fullscreenHeaderCopy: {
    flex: 1,
  },
  fullscreenTitle: {
    color: colors.surface,
  },
  fullscreenBackButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.primary800,
  },
  headerDescription: {
    marginTop: 5,
    color: colors.textMuted,
  },
  photoCount: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.errorSurface,
  },
  fullscreenPhotoCount: {
    backgroundColor: colors.primary800,
  },
  photoCountText: {
    color: colors.primary800,
  },
  fullscreenPhotoCountText: {
    color: colors.surface,
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: colors.primary800,
  },
  cameraFrame: {
    flex: 1,
    minHeight: 280,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: colors.textStrong,
  },
  fullscreenCameraFrame: {
    minHeight: 0,
    borderRadius: 0,
  },
  fullscreenSwitchButton: {
    position: "absolute",
    right: 16,
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.primary800,
    zIndex: 3,
  },
  fullscreenSwitchText: {
    ...typography.caption,
    color: colors.surface,
  },
  fullscreenShutter: {
    position: "absolute",
    zIndex: 3,
  },
  cameraPaused: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  cameraPausedText: {
    color: colors.surface,
    textAlign: "center",
  },
  cameraBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
  },
  fullscreenCameraBadge: {
    left: 16,
    backgroundColor: colors.primary800,
  },
  cameraBadgeText: {
    color: colors.surface,
    letterSpacing: 0.6,
  },
  cameraLoading: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  cameraLoadingText: {
    color: colors.surface,
    fontWeight: "600",
  },
  previewContainer: {
    flex: 1,
    gap: 12,
  },
  fullscreenPreviewContainer: {
    gap: 0,
  },
  preview: {
    flex: 1,
    minHeight: 280,
    borderRadius: 16,
    backgroundColor: colors.textStrong,
  },
  fullscreenPreview: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    minHeight: 0,
    borderRadius: 0,
  },
  fullscreenPreviewActions: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 3,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    minHeight: 48,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.primary800,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderColor: colors.primary800,
    borderWidth: 1,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.surface,
    textAlign: "center",
  },
  secondaryButtonText: {
    color: colors.primary800,
  },
  shutterButton: {
    width: 76,
    height: 76,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 40,
    borderWidth: 4,
    borderColor: colors.primary800,
    backgroundColor: colors.surface,
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary800,
  },
  message: {
    flex: 1,
    minHeight: 280,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  fullscreenError: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 4,
  },
  messageText: {
    color: colors.textBody,
    lineHeight: 22,
    textAlign: "center",
  },
  messageTitle: { ...typography.heading, color: colors.textStrong, textAlign: "center" },
  permissionIcon: {
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 36,
    backgroundColor: colors.primary100,
  },
  permissionHint: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: "center",
  },
  permissionActions: { width: "100%", flexDirection: "row", gap: spacing.sm },
});
