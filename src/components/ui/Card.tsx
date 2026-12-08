import React from "react";
import { Platform, View, ViewProps } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";

export function Card({ style, children, ...props }: ViewProps) {
  return (
    <View
      {...props}
      style={[{
        backgroundColor: colors.surface,
        borderRadius: spacing.radiusPanel,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.base,
        ...Platform.select({
          ios: { shadowColor: colors.primary900, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
          android: { elevation: 2 },
          default: {},
        }),
      }, style]}
    >
      {children}
    </View>
  );
}
