import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, admin } = useAuth();

  if (adminOnly) {
    return admin ? children : <Navigate to="/admin/login" replace />;
  }
  return user ? children : <Navigate to="/login" replace />;
}