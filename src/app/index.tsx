import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";

export default function IndexRedirect() {
  const router = useRouter();
  const { isAuthenticated, isReady } = useAuth();

  useEffect(() => {
    if (isReady) {
      router.replace(isAuthenticated ? "/(tabs)/dashboard" : "/login");
    }
  }, [isAuthenticated, isReady, router]);

  return null;
}
