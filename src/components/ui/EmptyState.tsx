import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";
import { Button } from "./Button";

export function EmptyState({ title, description, actionLabel, onAction }: { title: string; description: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: "center", padding: spacing.xl, backgroundColor: colors.surface, borderRadius: spacing.radiusPanel, borderWidth: 1, borderColor: colors.border }}>
      <Ionicons name="document-text-outline" size={40} color={colors.textMuted} />
      <Text style={[typography.heading, { color: colors.textStrong, marginTop: spacing.md, textAlign: "center" }]} maxFontSizeMultiplier={1.3}>{title}</Text>
      <Text style={[typography.body, { color: colors.textBody, marginTop: spacing.sm, textAlign: "center" }]} maxFontSizeMultiplier={1.3}>{description}</Text>
      {actionLabel && onAction ? <View style={{ marginTop: spacing.base, width: "100%" }}><Button label={actionLabel} onPress={onAction} variant="secondary" /></View> : null}
    </View>
  );
}
