import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, Text, ViewStyle } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  compact?: boolean;
};

export function Button({ label, onPress, variant = "primary", icon, loading, disabled, style, compact = false }: Props) {
  const primary = variant === "primary";
  const danger = variant === "danger";
  const secondary = variant === "secondary";
  const backgroundColor = primary ? colors.primary600 : danger ? colors.errorText : "transparent";
  const textColor = primary || danger ? colors.surface : colors.primary600;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [{
        height: 52,
        borderRadius: spacing.radiusControl,
        borderWidth: secondary || danger ? 1 : 0,
        borderColor: danger ? colors.errorText : colors.primary600,
        backgroundColor: pressed && primary ? colors.primary700 : backgroundColor,
        opacity: disabled ? 0.55 : 1,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: spacing.sm,
        paddingHorizontal: spacing.base,
      }, style]}
    >
      {loading ? <ActivityIndicator color={textColor} /> : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={textColor} /> : null}
          <Text
            style={[
              compact
                ? { ...typography.label, fontSize: 12, lineHeight: 16 }
                : typography.label,
              { color: textColor },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
