import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { File as ExpoFile } from "expo-file-system";
import * as Location from "expo-location";
// import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { DAMAGE_TYPES } from "../data/damageTypes";
import { LocationMapPreview } from "../components/ui/LocationMapPreview";
import { useAuth } from "../context/AuthContext";
import { useReportDraft } from "../context/ReportDraftContext";
import { reportService, getReportErrorMessage } from "../services/reportService";
import { notifyReporterOfSubmittedReport } from "../services/localNotificationService";
import { notifyAdminsOfNewReport } from "../services/pushNotificationService";
import { compressPhoto } from "../services/photoService";
import { styles as globalStyles } from "../style/UIstyles";
import { colors } from "../theme/colors";

const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"];
const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

type FormField = "building" | "room" | "damageType" | "severity" | "description" | "photos";
type FormErrors = Partial<Record<FormField, string>>;

const formatFileSize = (size: number) =>
  size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;

export default function LaporanKerusakanScreen() {
  const router = useRouter();
  const { isAuthenticated, isReady, userId, role } = useAuth();
  const { draft, updateDraft, clearDraft } = useReportDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPickingDocument, setIsPickingDocument] = useState(false);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [descriptionText, setDescriptionText] = useState(draft.description);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isReady, router]);

  const setFieldError = (field: FormField, message?: string) => {
    setErrors((current) => ({ ...current, [field]: message }));
  };

  const handleGetLocation = async () => {
    if (isGettingLocation || isSubmitting) return;
    setIsGettingLocation(true);
    setLocationError("");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error("Izin lokasi tidak diberikan. Lokasi GPS tetap opsional.");
      }

      const position = await Location.getCurrentPositionAsync({});
      setCoordinates({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch (error) {
      setLocationError(
        error instanceof Error
          ? error.message
          : "Lokasi perangkat tidak dapat diambil."
      );
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handlePickPhoto = async () => {
    if (isPickingPhoto || isSubmitting || draft.photoUris.length >= 3) return;
    setIsPickingPhoto(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });
      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) {
        throw new Error("Foto tidak dapat diakses dari perangkat.");
      }
      const photoUri = await compressPhoto(asset.uri, asset.width, asset.height);
      updateDraft({ photoUris: [...draft.photoUris, photoUri] });
      setFieldError("photos");
    } catch (error) {
      Alert.alert(
        "Gagal Memilih Foto",
        error instanceof Error ? error.message : "Foto tidak dapat diakses."
      );
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const handlePickDocument = async () => {
    if (isPickingDocument || isSubmitting) return;
    setIsPickingDocument(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ALLOWED_DOCUMENT_TYPES,
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      const extension = `.${asset.name.split(".").pop()?.toLowerCase() ?? ""}`;
      const mimeType = asset.mimeType?.toLowerCase() ?? "";
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        Alert.alert(
          "Format Tidak Didukung",
          "Pilih file PDF, JPG, PNG, DOC, atau DOCX."
        );
        return;
      }

      const reportedSize =
        Platform.OS === "web" ? asset.file?.size ?? asset.size : asset.size;
      const fileSize =
        reportedSize && reportedSize > 0
          ? reportedSize
          : Platform.OS === "web"
            ? undefined
            : new ExpoFile(asset.uri).size;
      if (!fileSize || fileSize <= 0) {
        Alert.alert(
          "Ukuran File Tidak Diketahui",
          "File tidak dapat diperiksa. Silakan pilih file lain."
        );
        return;
      }
      if (fileSize > MAX_DOCUMENT_SIZE) {
        Alert.alert("File Terlalu Besar", "Ukuran file maksimal 5 MB.");
        return;
      }

      updateDraft({
        document: {
          uri: asset.uri,
          name: asset.name,
          mimeType:
            mimeType === "application/octet-stream" || !mimeType
              ? MIME_TYPES_BY_EXTENSION[extension]
              : mimeType,
          size: fileSize,
        },
      });
    } catch (error) {
      Alert.alert(
        "Gagal Memilih Dokumen",
        error instanceof Error ? error.message : "Dokumen tidak dapat dipilih."
      );
    } finally {
      setIsPickingDocument(false);
    }
  };

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (draft.building.trim().length < 2) {
      nextErrors.building = "Nama gedung minimal 2 karakter.";
    }
    if (draft.room.trim().length < 2) {
      nextErrors.room = "Nama ruangan minimal 2 karakter.";
    }
    if (!draft.damageType) {
      nextErrors.damageType = "Pilih jenis kerusakan.";
    }
    if (!draft.severity) {
      nextErrors.severity = "Pilih tingkat keparahan.";
    }
    if (descriptionText.trim().length < 10) {
      nextErrors.description = "Deskripsi minimal 10 karakter.";
    }
    if (draft.photoUris.length < 3) {
      nextErrors.photos = "Lampirkan tepat 3 foto bukti.";
    } else if (draft.photoUris.length > 3) {
      nextErrors.photos = "Maksimal 3 foto.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
    // setErrors(nextErrors);
    // const isValid = Object.keys(nextErrors).length === 0;
    // if (!isValid && Platform.OS !== "web") {
    //   void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    // }
    // return isValid;
  };

  const handleSubmit = async () => {
    if (isSubmitting || isGettingLocation || !validate()) return;
    if (!userId) {
      Alert.alert("Sesi Berakhir", "Silakan login kembali untuk menyimpan laporan.");
      router.replace("/login");
      return;
    }

    updateDraft({ description: descriptionText });
    setIsSubmitting(true);
    try {
      const savedReport = await reportService.createReport({
        building: draft.building.trim(),
        room: draft.room.trim(),
        damageType: draft.damageType,
        severity: draft.severity,
        description: descriptionText.trim(),
        photoUris: draft.photoUris,
        document: draft.document,
        userId,
      });

      // Fire-and-forget: notifikasi gagal tidak menggagalkan submit laporan.
      void notifyReporterOfSubmittedReport(savedReport);
      void notifyAdminsOfNewReport(savedReport);

      clearDraft();
      setDescriptionText("");
      router.replace({
        pathname: "/riwayat-pelaporan",
        params: { afterSubmit: "1" },
      });
    } catch (error) {
      Alert.alert(
        "Gagal Mengirim Laporan",
        getReportErrorMessage(error)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady || !isAuthenticated) {
    return null;
  }

  if (role === "admin") {
    return (
      <SafeAreaView style={globalStyles.container}>
        <StatusBar style="dark" />
        <View style={[globalStyles.content, { flex: 1, justifyContent: "center" }]}>
          <View style={[globalStyles.card, { alignItems: "center", gap: 12 }]}>
            <Ionicons name="shield-checkmark-outline" size={44} color={colors.primary800} />
            <Text style={[globalStyles.sectionTitle, { textAlign: "center" }]}>
              Mode Admin
            </Text>
            <Text style={[globalStyles.sectionDescription, { textAlign: "center" }]}>
              Akun admin digunakan untuk meninjau dan memproses laporan mahasiswa, bukan mengirim laporan baru.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.replace("/riwayat-pelaporan")}
              style={{
                minHeight: 48,
                paddingHorizontal: 20,
                borderRadius: 12,
                backgroundColor: colors.primary600,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: colors.surface, fontWeight: "600" }}>
                Buka Kelola Laporan Masuk
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          <View style={globalStyles.content}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.back()}
              style={formStyles.backButton}
              disabled={isSubmitting}
            >
              <View style={{ flexDirection: "row", alignItems: "center", minHeight: 44, gap: 4 }}>
                <Ionicons name="chevron-back" size={24} color={colors.primary800} />
                <Text style={formStyles.backButtonText}>Kembali</Text>
              </View>
            </TouchableOpacity>

            <View style={globalStyles.card}>
              <Text style={globalStyles.sectionTitle}>Lapor Kerusakan</Text>
              <Text style={globalStyles.sectionDescription}>
                Lengkapi informasi dan sertakan tepat 3 foto bukti.
              </Text>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Nama Gedung *</Text>
                <TextInput
                  style={globalStyles.formInput}
                  placeholder="Contoh: GKB 2"
                  placeholderTextColor={colors.textMuted}
                  value={draft.building}
                  onChangeText={(building) => {
                    updateDraft({ building });
                    setFieldError("building");
                  }}
                  editable={!isSubmitting}
                  maxLength={100}
                />
                {errors.building ? <FieldError message={errors.building} /> : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Ruangan *</Text>
                <TextInput
                  style={globalStyles.formInput}
                  placeholder="Contoh: Ruang 308"
                  placeholderTextColor={colors.textMuted}
                  value={draft.room}
                  onChangeText={(room) => {
                    updateDraft({ room });
                    setFieldError("room");
                  }}
                  editable={!isSubmitting}
                  maxLength={100}
                />
                {errors.room ? <FieldError message={errors.room} /> : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Lokasi GPS (opsional)</Text>
                <Text style={globalStyles.sectionDescription}>
                  Ambil koordinat perangkat saat ini untuk melengkapi lokasi laporan.
                </Text>
                <TouchableOpacity
                  style={[
                    formStyles.outlineButton,
                    (isGettingLocation || isSubmitting) &&
                      formStyles.disabledButton,
                  ]}
                  onPress={() => void handleGetLocation()}
                  disabled={isGettingLocation || isSubmitting}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: isGettingLocation || isSubmitting,
                  }}
                >
                  <Text style={formStyles.outlineButtonText}>
                    {isGettingLocation
                      ? "Mengambil lokasi..."
                      : coordinates
                        ? "Perbarui Lokasi GPS"
                        : "Gunakan Lokasi Saya"}
                  </Text>
                </TouchableOpacity>
                {coordinates ? (
                  <>
                    <View style={formStyles.locationResult}>
                      <Ionicons
                        name="location-outline"
                        size={18}
                        color={colors.primary800}
                      />
                      <Text style={formStyles.locationCoordinates}>
                        {coordinates.latitude.toFixed(6)},{" "}
                        {coordinates.longitude.toFixed(6)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setCoordinates(null)}
                        disabled={isSubmitting}
                        accessibilityRole="button"
                        accessibilityLabel="Hapus lokasi GPS"
                      >
                        <Text style={formStyles.removeDocument}>Hapus</Text>
                      </TouchableOpacity>
                    </View>
                    <LocationMapPreview
                      key={`${coordinates.latitude},${coordinates.longitude}`}
                      coordinates={coordinates}
                    />
                  </>
                ) : null}
                {locationError ? <FieldError message={locationError} /> : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Jenis Kerusakan *</Text>
                <View style={formStyles.options}>
                  {DAMAGE_TYPES.map((damageType) => (
                    <OptionButton
                      key={damageType}
                      label={damageType}
                      selected={draft.damageType === damageType}
                      disabled={isSubmitting}
                      onPress={() => {
                        updateDraft({ damageType });
                        setFieldError("damageType");
                      }}
                    />
                  ))}
                </View>
                {errors.damageType ? (
                  <FieldError message={errors.damageType} />
                ) : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Tingkat Keparahan *</Text>
                <View style={formStyles.options}>
                  {(["ringan", "sedang", "berat"] as const).map((severity) => (
                    <OptionButton
                      key={severity}
                      label={severity[0].toUpperCase() + severity.slice(1)}
                      selected={draft.severity === severity}
                      disabled={isSubmitting}
                      onPress={() => {
                        updateDraft({ severity });
                        setFieldError("severity");
                      }}
                    />
                  ))}
                </View>
                {errors.severity ? (
                  <FieldError message={errors.severity} />
                ) : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Deskripsi Kendala *</Text>
                <TextInput
                  style={globalStyles.formTextArea}
                  placeholder="Jelaskan kerusakan yang ditemukan (minimal 10 karakter)..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
                  value={descriptionText}
                  onChangeText={(text) => {
                    setDescriptionText(text);
                    setFieldError("description");
                  }}
                  onBlur={() => updateDraft({ description: descriptionText })}
                  editable={!isSubmitting}
                  maxLength={2000}
                />
                {errors.description ? (
                  <FieldError message={errors.description} />
                ) : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>
                  Foto Kerusakan * ({draft.photoUris.length}/3)
                </Text>
                <Text style={globalStyles.sectionDescription}>
                  Wajib melampirkan tepat 3 foto dari galeri atau kamera.
                </Text>
                {draft.photoUris.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={formStyles.photoList}
                  >
                    {draft.photoUris.map((uri, index) => (
                      <View key={`${uri}-${index}`} style={formStyles.photoItem}>
                        <Image
                          source={{ uri }}
                          style={formStyles.thumbnail}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                          accessibilityLabel={`Foto kerusakan ${index + 1}`}
                        />
                        <TouchableOpacity
                          style={formStyles.removePhoto}
                          onPress={() => {
                            updateDraft({
                              photoUris: draft.photoUris.filter(
                                (_, itemIndex) => itemIndex !== index
                              ),
                            });
                            setFieldError("photos");
                          }}
                          disabled={isSubmitting}
                          accessibilityRole="button"
                          accessibilityLabel={`Hapus foto ${index + 1}`}
                        >
                          <Text style={formStyles.removePhotoText}>Hapus</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                ) : null}
                {draft.photoUris.length < 3 ? (
                  <View style={formStyles.photoActions}>
                    <TouchableOpacity
                      style={[
                        formStyles.outlineButton,
                        isPickingPhoto && formStyles.disabledButton,
                      ]}
                      onPress={() => void handlePickPhoto()}
                      disabled={isPickingPhoto || isPickingDocument || isSubmitting}
                      accessibilityRole="button"
                      accessibilityState={{
                        disabled: isPickingPhoto || isPickingDocument || isSubmitting,
                      }}
                    >
                      <Text style={formStyles.outlineButtonText}>
                        {isPickingPhoto ? "Memilih Foto..." : "Pilih Foto dari Galeri"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        formStyles.outlineButton,
                        (isPickingPhoto || isPickingDocument || isSubmitting) &&
                          formStyles.disabledButton,
                      ]}
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/kamera",
                          params: { source: "form" },
                        })
                      }
                      disabled={isPickingPhoto || isPickingDocument || isSubmitting}
                      accessibilityRole="button"
                      accessibilityState={{
                        disabled: isPickingPhoto || isPickingDocument || isSubmitting,
                      }}
                    >
                      <Text style={formStyles.outlineButtonText}>
                        Ambil Foto dengan Kamera
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
                {errors.photos ? <FieldError message={errors.photos} /> : null}
              </View>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>
                  Dokumen Pendukung (opsional)
                </Text>
                {draft.document ? (
                  <View style={formStyles.documentCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={formStyles.documentName} numberOfLines={2}>
                        {draft.document.name}
                      </Text>
                      <Text style={formStyles.documentSize}>
                        {formatFileSize(draft.document.size)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => updateDraft({ document: null })}
                      disabled={isSubmitting}
                      accessibilityRole="button"
                      accessibilityLabel="Hapus dokumen"
                    >
                      <Text style={formStyles.removeDocument}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
                <TouchableOpacity
                  style={formStyles.outlineButton}
                  onPress={() => void handlePickDocument()}
                  disabled={isPickingDocument || isSubmitting}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: isPickingDocument || isSubmitting,
                  }}
                >
                  <Text style={formStyles.outlineButtonText}>
                    {isPickingDocument
                      ? "Memilih Dokumen..."
                      : draft.document
                        ? "Ganti Dokumen"
                        : "Pilih Dokumen"}
                  </Text>
                </TouchableOpacity>
                <Text style={formStyles.helperText}>
                  PDF, JPG, PNG, DOC, atau DOCX. Maksimal 5 MB. Akses hanya ke file yang dipilih.
                </Text>
              </View>

            </View>
          </View>
        </ScrollView>
        <View style={formStyles.submitFooter}>
          <TouchableOpacity
            style={[
              globalStyles.submitButton,
              (isSubmitting ||
                isPickingDocument ||
                isPickingPhoto ||
                isGettingLocation) &&
                formStyles.disabledButton,
            ]}
            activeOpacity={0.85}
            onPress={() => void handleSubmit()}
            disabled={
              isSubmitting ||
              isPickingDocument ||
              isPickingPhoto ||
              isGettingLocation
            }
            accessibilityRole="button"
            accessibilityState={{
              disabled:
                isSubmitting ||
                isPickingDocument ||
                isPickingPhoto ||
                isGettingLocation,
            }}
          >
            {isSubmitting ? (
              <View style={formStyles.submitting}>
                <ActivityIndicator color={colors.surface} />
                <Text style={globalStyles.submitButtonText}>
                  Menyimpan laporan...
                </Text>
              </View>
            ) : (
              <Text style={globalStyles.submitButtonText}>Simpan Laporan</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <Text accessibilityRole="alert" style={formStyles.fieldError}>
      {message}
    </Text>
  );
}

function OptionButton({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[
        formStyles.option,
        selected && formStyles.selectedOption,
        disabled && formStyles.disabledButton,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
    >
      <Text
        style={[
          formStyles.optionText,
          selected && formStyles.selectedOptionText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const formStyles = StyleSheet.create({
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  backButtonText: {
    color: colors.primary800,
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  option: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surface,
  },
  selectedOption: {
    borderColor: colors.primary800,
    backgroundColor: colors.errorSurface,
  },
  optionText: {
    color: colors.textBody,
    fontWeight: "600",
  },
  selectedOptionText: {
    color: colors.primary800,
  },
  fieldError: {
    color: colors.errorText,
    marginTop: 6,
  },
  outlineButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primary800,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
    backgroundColor: colors.surface,
  },
  outlineButtonText: {
    color: colors.primary800,
  },
  disabledButton: {
    opacity: 0.55,
  },
  photoList: {
    gap: 12,
    paddingVertical: 8,
  },
  photoActions: {
    gap: 8,
  },
  photoItem: {
    alignItems: "center",
    gap: 6,
  },
  thumbnail: {
    width: 112,
    height: 112,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  removePhoto: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  removePhotoText: {
    color: colors.errorText,
  },
  documentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.primary50,
  },
  locationCoordinates: {
    flex: 1,
    color: colors.textStrong,
  },
  documentName: {
    color: colors.textStrong,
  },
  documentSize: {
    color: colors.textMuted,
    marginTop: 4,
  },
  removeDocument: {
    color: colors.errorText,
    minHeight: 44,
    textAlignVertical: "center",
  },
  helperText: {
    color: colors.textMuted,
    marginTop: 6,
  },
  submitFooter: {
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  submitting: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
});
