import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

type Props = {
  variant: "info" | "success" | "warning" | "error";
  message: string;
  compact?: boolean;
};

export function Banner({ variant, message, compact = false }: Props) {
  const config = {
    info: { icon: "information-circle" as const, surface: colors.primary50, border: colors.primary100, text: colors.primary800 },
    success: { icon: "checkmark-circle" as const, surface: colors.successSurface, border: colors.successBorder, text: colors.successText },
    warning: { icon: "warning" as const, surface: colors.warningSurface, border: colors.warningBorder, text: colors.warningText },
    error: { icon: "alert-circle" as const, surface: colors.errorSurface, border: colors.errorBorder, text: colors.errorText },
  }[variant];

  return (
    <View accessibilityRole="alert" style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, backgroundColor: config.surface, borderWidth: 1, borderColor: config.border, borderRadius: spacing.radiusBadge, padding: spacing.md, marginBottom: spacing.base }}>
      <Ionicons name={config.icon} size={20} color={config.text} />
      <Text
        style={[
          typography.caption,
          compact && { fontSize: 11, lineHeight: 15 },
          { color: config.text, flex: 1 },
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {message}
      </Text>
    </View>
  );
}
