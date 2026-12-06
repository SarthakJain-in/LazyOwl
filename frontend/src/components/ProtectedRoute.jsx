import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import { isTokenExpired } from "../services/authService";

export default function ProtectedRoute() {
  const user = useAppStore((s) => s.user);
  const logout = useAppStore((s) => s.logout);
  const expired = !user || isTokenExpired(user.token);

  useEffect(() => {
    if (user && isTokenExpired(user.token)) {
      logout();
    }
  }, [user, logout]);

  // If no user is logged in or JWT is expired, redirect to login page
  if (expired) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated, render the child routes
  return <Outlet />;
}
