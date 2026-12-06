import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { Text, View, type ColorValue } from "react-native";
import { useAuth } from "../../context/AuthContext";

function TabIcon({
  glyph,
  color,
  size,
  prominent = false,
}: {
  glyph: string;
  color: ColorValue;
  size: number;
  prominent?: boolean;
}) {
  if (prominent) {
    return (
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          marginTop: -19,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#7F1D1D",
          borderWidth: 3,
          borderColor: "#FFFFFF",
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 27, lineHeight: 32 }}>
          {glyph}
        </Text>
      </View>
    );
  }
  if (glyph === "profile") {
    return (
      <View
        style={{
          width: 22,
          height: 22,
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            width: 17,
            height: 9,
            borderTopLeftRadius: 9,
            borderTopRightRadius: 9,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }
  return (
    <Text style={{ color, fontSize: size + 3, lineHeight: size + 7 }}>
      {glyph}
    </Text>
  );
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
        tabBarActiveTintColor: "#7F1D1D",
        tabBarInactiveTintColor: "#64748B",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarStyle: {
          height: 68,
          paddingTop: 7,
          paddingBottom: 7,
          borderTopColor: "#E2E8F0",
          backgroundColor: "#FFFFFF",
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <TabIcon glyph="⌂" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="kamera"
        options={{
          title: "Kamera",
          tabBarLabel: "Kamera",
          tabBarIcon: () => (
            <TabIcon glyph="◎" color="#FFFFFF" size={28} prominent />
          ),
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: "Profil",
          tabBarLabel: "Profil",
          tabBarIcon: ({ color, size }) => (
            <TabIcon glyph="profile" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
