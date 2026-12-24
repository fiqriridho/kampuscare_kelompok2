import { Platform, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { width: "100%", maxWidth: 1080, alignSelf: "center", paddingHorizontal: spacing.screen, paddingVertical: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: spacing.radiusPanel, borderWidth: 1, borderColor: colors.border, padding: spacing.base, marginBottom: spacing.base, ...Platform.select({ ios: { shadowColor: colors.primary900, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 }, android: { elevation: 2 }, default: {} }) },
  heroCard: { backgroundColor: colors.primary800, borderRadius: spacing.radiusPanel, padding: spacing.lg, marginBottom: spacing.lg },
  heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  heroBadge: { backgroundColor: colors.primary700, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: spacing.radiusBadge },
  heroBadgeText: { ...typography.caption, color: colors.surface },
  heroSubtitle: { ...typography.label, color: colors.primary100, marginBottom: spacing.xs },
  heroTitle: { ...typography.display, color: colors.surface },
  heroDesc: { ...typography.body, color: colors.surface, marginTop: spacing.sm, maxWidth: 720 },
  sectionTitle: { ...typography.heading, color: colors.textStrong },
  sectionDescription: { ...typography.body, color: colors.textMuted, marginBottom: spacing.base },
  actionButton: { minHeight: 52, flex: 1, minWidth: 200, backgroundColor: colors.primary600, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: spacing.radiusControl, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.sm },
  actionButtonText: { ...typography.label, color: colors.surface },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  badge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: spacing.radiusBadge, alignSelf: "flex-start" },
  badgeText: { ...typography.caption },
  formGroup: { marginBottom: spacing.base },
  formLabel: { ...typography.label, color: colors.textStrong, marginBottom: spacing.sm },
  formInput: { minHeight: 50, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusBadge, paddingHorizontal: spacing.base, paddingVertical: spacing.md, ...typography.body, color: colors.textStrong },
  formTextArea: { minHeight: 100, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusBadge, paddingHorizontal: spacing.base, paddingVertical: spacing.md, ...typography.body, color: colors.textStrong, textAlignVertical: "top" },
  submitButton: { minHeight: 52, backgroundColor: colors.primary600, borderRadius: spacing.radiusControl, alignItems: "center", justifyContent: "center", paddingVertical: spacing.md, marginTop: spacing.sm },
  submitButtonText: { ...typography.label, color: colors.surface },
});
