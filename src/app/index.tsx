import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";

export default function IndexRedirect() {
  const router = useRouter();
  const { isReady } = useAuth();

  useEffect(() => {
    if (isReady) {
      router.replace("/login");
    }
  }, [isReady, router]);

  return null;
}
