import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
import * as DocumentPicker from "expo-document-picker";
import { File as ExpoFile } from "expo-file-system";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { DAMAGE_TYPES } from "../data/damageTypes";
import { useAuth } from "../context/AuthContext";
import { useReportDraft } from "../context/ReportDraftContext";
import { localReportService } from "../services/localReportService";
import { styles as globalStyles } from "../style/UIstyles";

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
  const { isAuthenticated, isReady, userId } = useAuth();
  const { draft, updateDraft, clearDraft } = useReportDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPickingDocument, setIsPickingDocument] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isReady, router]);

  const setFieldError = (field: FormField, message?: string) => {
    setErrors((current) => ({ ...current, [field]: message }));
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
      if (
        !ALLOWED_EXTENSIONS.includes(extension) ||
        (mimeType &&
          mimeType !== "application/octet-stream" &&
          !ALLOWED_DOCUMENT_TYPES.includes(mimeType))
      ) {
        Alert.alert(
          "Format Tidak Didukung",
          "Pilih file PDF, JPG, PNG, DOC, atau DOCX."
        );
        return;
      }

      const fileSize =
        asset.size ??
        (Platform.OS === "web" && asset.file
          ? asset.file.size
          : Platform.OS === "web"
            ? undefined
            : new ExpoFile(asset.uri).size);
      if (fileSize === undefined || fileSize <= 0) {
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
    if (draft.description.trim().length < 10) {
      nextErrors.description = "Deskripsi minimal 10 karakter.";
    }
    if (draft.photoUris.length === 0) {
      nextErrors.photos = "Minimal satu foto diperlukan.";
    } else if (draft.photoUris.length > 3) {
      nextErrors.photos = "Maksimal 3 foto.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting || !validate()) return;
    if (!userId) {
      Alert.alert("Sesi Berakhir", "Silakan login kembali untuk menyimpan laporan.");
      router.replace("/login");
      return;
    }

    setIsSubmitting(true);
    try {
      await localReportService.saveReport({
        building: draft.building.trim(),
        room: draft.room.trim(),
        damageType: draft.damageType,
        severity: draft.severity,
        description: draft.description.trim(),
        photoUris: draft.photoUris,
        document: draft.document,
        userId,
      });

      clearDraft();
      router.replace({
        pathname: "/(tabs)/profil",
        params: { showHistory: "1" },
      });
    } catch (error) {
      Alert.alert(
        "Gagal Menyimpan Laporan",
        error instanceof Error
          ? error.message
          : "Laporan tidak dapat disimpan di perangkat."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady || !isAuthenticated) {
    return null;
  }

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <View style={globalStyles.content}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.back()}
              style={formStyles.backButton}
              disabled={isSubmitting}
            >
              <Text style={formStyles.backButtonText}>‹ Kembali</Text>
            </TouchableOpacity>

            <View style={globalStyles.card}>
              <Text style={globalStyles.sectionTitle}>Lapor Kerusakan</Text>
              <Text style={globalStyles.sectionDescription}>
                Lengkapi informasi dan sertakan minimal satu foto bukti.
              </Text>

              <View style={globalStyles.formGroup}>
                <Text style={globalStyles.formLabel}>Nama Gedung *</Text>
                <TextInput
                  style={globalStyles.formInput}
                  placeholder="Contoh: GKB 2"
                  placeholderTextColor="#94A3B8"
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
                  placeholderTextColor="#94A3B8"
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
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={4}
                  value={draft.description}
                  onChangeText={(description) => {
                    updateDraft({ description });
                    setFieldError("description");
                  }}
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
                  Satu foto sudah cukup. Foto tambahan tidak wajib.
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
                {draft.photoUris.length === 0 ? (
                  <TouchableOpacity
                    style={[
                      formStyles.outlineButton,
                      isSubmitting && formStyles.disabledButton,
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: "/(tabs)/kamera",
                        params: { source: "form" },
                      })
                    }
                    disabled={isSubmitting}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isSubmitting }}
                  >
                    <Text style={formStyles.outlineButtonText}>
                      Ambil Foto dengan Kamera
                    </Text>
                  </TouchableOpacity>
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
                  PDF, JPG, PNG, DOC, atau DOCX. Maksimal 5 MB.
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  globalStyles.submitButton,
                  (isSubmitting || isPickingDocument) && formStyles.disabledButton,
                ]}
                activeOpacity={0.85}
                onPress={() => void handleSubmit()}
                disabled={isSubmitting || isPickingDocument}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isSubmitting || isPickingDocument,
                }}
              >
                {isSubmitting ? (
                  <View style={formStyles.submitting}>
                    <ActivityIndicator color="#FFFFFF" />
                    <Text style={globalStyles.submitButtonText}>
                      Menyimpan laporan...
                    </Text>
                  </View>
                ) : (
                  <Text style={globalStyles.submitButtonText}>Simpan Laporan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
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
    color: "#7F1D1D",
    fontSize: 15,
    fontWeight: "700",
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
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
  },
  selectedOption: {
    borderColor: "#7F1D1D",
    backgroundColor: "#FFF1F2",
  },
  optionText: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "600",
  },
  selectedOptionText: {
    color: "#7F1D1D",
    fontWeight: "800",
  },
  fieldError: {
    color: "#9F1239",
    marginTop: 6,
    fontSize: 12,
  },
  outlineButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#7F1D1D",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
    backgroundColor: "#FFFFFF",
  },
  outlineButtonText: {
    color: "#7F1D1D",
    fontSize: 14,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.55,
  },
  photoList: {
    gap: 12,
    paddingVertical: 8,
  },
  photoItem: {
    alignItems: "center",
    gap: 6,
  },
  thumbnail: {
    width: 112,
    height: 112,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },
  removePhoto: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  removePhotoText: {
    color: "#9F1239",
    fontSize: 12,
    fontWeight: "700",
  },
  documentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  documentName: {
    color: "#0F172A",
    fontSize: 13,
    fontWeight: "700",
  },
  documentSize: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 4,
  },
  removeDocument: {
    color: "#9F1239",
    fontWeight: "700",
    minHeight: 44,
    textAlignVertical: "center",
  },
  helperText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 6,
  },
  submitting: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
});
