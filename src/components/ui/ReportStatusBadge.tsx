import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";
import type { ReportStatus } from "../../services/reportService";

const statusAppearance: Record<
  ReportStatus,
  { label: string; foreground: string; background: string; icon: React.ComponentProps<typeof Ionicons>["name"] }
> = {
  dikirim: { label: "Dikirim", foreground: colors.textBody, background: colors.border, icon: "paper-plane-outline" },
  diterima: { label: "Diterima", foreground: colors.infoText, background: colors.infoSurface, icon: "checkmark-circle-outline" },
  diproses: { label: "Diproses", foreground: colors.warningText, background: colors.warningSurface, icon: "time-outline" },
  selesai: { label: "Selesai", foreground: colors.successText, background: colors.successSurface, icon: "checkmark-circle" },
  ditolak: { label: "Ditolak", foreground: colors.errorText, background: colors.errorSurface, icon: "close-circle" },
};

export function ReportStatusBadge({
  status,
  compact = false,
}: {
  status: ReportStatus;
  compact?: boolean;
}) {
  const appearance = statusAppearance[status];
  return (
    <View style={{ minHeight: 28, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: spacing.radiusBadge, backgroundColor: appearance.background }}>
      <Ionicons name={appearance.icon} size={16} color={appearance.foreground} />
      <Text
        style={[
          typography.caption,
          compact && { fontSize: 11, lineHeight: 15 },
          { color: appearance.foreground },
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {appearance.label}
      </Text>
    </View>
  );
}

export function reportStatusLabel(status: ReportStatus) {
  return statusAppearance[status].label;
}
