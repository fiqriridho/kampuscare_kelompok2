import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { Platform, Text, View, type ColorValue } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

const tabBarStyle = {
  height: 72,
  paddingTop: 8,
  paddingBottom: 8,
  borderTopWidth: 1,
  borderTopColor: colors.border,
  backgroundColor: colors.surface,
};

function TabIcon({
  name,
  color,
  size,
  focused = false,
  label,
  prominent = false,
}: {
  name: React.ComponentProps<typeof Ionicons>["name"];
  color: ColorValue;
  size: number;
  focused?: boolean;
  label?: string;
  prominent?: boolean;
}) {
  if (prominent) {
    return (
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          marginTop: -20,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.primary800,
          borderWidth: 3,
          borderColor: colors.surface,
        }}
      >
        <Ionicons name={name} size={28} color={colors.surface} />
      </View>
    );
  }
  const iconColor = typeof color === "string" ? color : colors.textMuted;
  if (focused && label) {
    return (
      <View
        style={{
          height: 42,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          alignSelf: "center",
          gap: 8,
          paddingHorizontal: 14,
          borderRadius: 21,
          backgroundColor: colors.primary800,
        }}
      >
        <Ionicons name={name} size={20} color={colors.surface} />
        <Text
          style={{ ...typography.caption, color: colors.surface }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    );
  }
  return <Ionicons name={name} size={size} color={iconColor} />;
}

export default function TabLayout() {
  const router = useRouter();
  const { isAuthenticated, isReady } = useAuth();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isReady, router]);

  if (!isReady || !isAuthenticated) {
    return null;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarIconStyle: { width: "auto" },
        tabBarActiveTintColor: colors.primary600,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              name={focused ? "grid" : "grid-outline"}
              color={color}
              size={24}
              focused={focused}
              label={Platform.OS === "web" ? "Dashboard" : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="kamera"
        options={{
          title: "Kamera",
          tabBarLabel: "Kamera",
          tabBarStyle:
            Platform.OS === "web" ? tabBarStyle : { display: "none" },
          tabBarIcon: () => (
            <TabIcon name="camera" color={colors.surface} size={28} prominent />
          ),
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: "Profil",
          tabBarLabel: "Profil",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              name={focused ? "person" : "person-outline"}
              color={color}
              size={24}
              focused={focused}
              label={Platform.OS === "web" ? "Profil" : undefined}
            />
          ),
        }}
      />
    </Tabs>
  );
}
