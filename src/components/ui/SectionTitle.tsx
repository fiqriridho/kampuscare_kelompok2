import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md }}>
      <View style={{ width: 4, height: 20, borderRadius: 2, backgroundColor: colors.primary600 }} />
      <Text style={typography.heading} maxFontSizeMultiplier={1.3}>{children}</Text>
    </View>
  );
}
