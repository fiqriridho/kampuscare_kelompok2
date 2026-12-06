import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, Text, TextInput, TextInputProps, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

type Props = TextInputProps & {
  label: string;
  error?: string;
  password?: boolean;
};

export function TextField({ label, error, password, style, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ marginBottom: spacing.base }}>
      <Text style={[typography.label, { color: colors.textStrong, marginBottom: spacing.sm }]} maxFontSizeMultiplier={1.3}>{label}</Text>
      <View style={{
        height: 56,
        borderRadius: spacing.radiusBadge,
        borderWidth: error || focused ? 1.5 : 0,
        borderColor: error ? colors.errorText : focused ? colors.primary600 : "transparent",
        backgroundColor: colors.fieldSurface,
        flexDirection: "row",
        alignItems: "center",
      }}>
        <TextInput
          {...props}
          secureTextEntry={password ? !visible : props.secureTextEntry}
          onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
          placeholderTextColor={colors.textMuted}
          style={[typography.body, { flex: 1, height: "100%", color: colors.textStrong, paddingHorizontal: 14 }, style]}
          maxFontSizeMultiplier={1.3}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? "Sembunyikan password" : "Tampilkan password"}
            onPress={() => setVisible((value) => !value)}
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name={visible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.primary800} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
          <Ionicons name="alert-circle" size={16} color={colors.errorText} />
          <Text style={[typography.caption, { color: colors.errorText, flex: 1 }]} maxFontSizeMultiplier={1.3}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
