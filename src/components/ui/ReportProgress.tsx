import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";
import type { ReportStatus } from "../../services/reportService";

const stages: { status: ReportStatus; label: string }[] = [
  { status: "dikirim", label: "Dikirim" },
  { status: "diterima", label: "Diterima" },
  { status: "diproses", label: "Diproses" },
  { status: "selesai", label: "Selesai" },
];

const pendingLabels: Record<ReportStatus, string> = {
  dikirim: "Belum dikirim",
  diterima: "Belum diterima",
  diproses: "Belum diproses",
  selesai: "Belum selesai",
  ditolak: "Dihentikan",
};

export function ReportProgress({
  status,
  compact = false,
}: {
  status: ReportStatus;
  compact?: boolean;
}) {
  const activeStage = stages.findIndex((stage) => stage.status === status);
  const currentStage = status === "ditolak" ? -1 : activeStage;

  return (
    <View accessibilityLabel={`Progres laporan: ${status}`}>
      {status === "ditolak" ? (
        <Text
          style={[
            typography.caption,
            compact && { fontSize: 11, lineHeight: 15 },
            { color: colors.errorText, marginBottom: spacing.sm },
          ]}
        >
          Laporan ditolak
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        {stages.map((stage, index) => {
          const reached = index <= currentStage;
          const isCurrent = index === currentStage;
          const icon = reached ? "checkmark-circle" : "ellipse-outline";
          return (
            <React.Fragment key={stage.status}>
              <View style={{ width: 62, alignItems: "center" }}>
                <Ionicons name={icon} size={20} color={reached ? colors.primary600 : colors.border} />
                <Text
                  style={[
                    typography.caption,
                    compact && { fontSize: 10, lineHeight: 13 },
                    {
                      color: isCurrent ? colors.primary800 : colors.textMuted,
                      textAlign: "center",
                      marginTop: spacing.xs,
                    },
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  {stage.label}
                </Text>
                <Text
                  style={[
                    typography.caption,
                    compact && { fontSize: 10, lineHeight: 13 },
                    {
                      color: isCurrent ? colors.primary800 : colors.textMuted,
                      textAlign: "center",
                      marginTop: spacing.xs,
                    },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {status === "ditolak"
                    ? pendingLabels.ditolak
                    : isCurrent
                      ? "Saat ini"
                      : reached
                        ? "Terlalui"
                        : pendingLabels[stage.status]}
                </Text>
              </View>
              {index < stages.length - 1 ? (
                <View style={{ height: 2, flex: 1, marginTop: 9, backgroundColor: index < currentStage ? colors.primary600 : colors.border }} />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}
