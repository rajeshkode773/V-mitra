import { useAuth } from "@/lib/auth";
import { Redirect } from "wouter";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();

  if (!token) {
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}
