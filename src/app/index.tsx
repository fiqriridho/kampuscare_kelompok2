import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";

export default function IndexRedirect() {
  const { isReady, isAuthenticated } = useAuth();
  if (!isReady) return null;
  return <Redirect href={isAuthenticated ? "/(tabs)/dashboard" : "/login"} />;
}
