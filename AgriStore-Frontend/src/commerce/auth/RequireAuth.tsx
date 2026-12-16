import { useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
export default function RequireAuth({ admin = false }: { admin?: boolean }) {
  const { user, role, loading, refreshRole, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const location = useLocation();
  if (loading)
    return <div className="container auth-panel">Checking your session…</div>;
  if (!user)
    return (
      <Navigate
        to={admin ? "/admin/login" : "/login"}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  if (role === null)
    return (
      <div className="container auth-panel">
        <p role="status">{checking ? "Checking your session…" : "We couldn’t verify your account. Please retry or sign in again."}</p>
        <div className="button-row">
          <button className="primary-button" disabled={checking} onClick={async () => {
            setChecking(true);
            try { await refreshRole(); }
            catch { /* Keep the retry prompt visible. */ }
            finally { setChecking(false); }
          }}>Retry</button>
          <button disabled={checking} onClick={() => void logout()}>Sign out</button>
        </div>
      </div>
    );
  if (admin && role !== "ADMIN")
    return (
      <section className="container auth-panel">
        <h1>Access denied</h1>
        <p>Your account does not have administrator access.</p>
        <Link to="/account">Return to your account</Link>
        <p>
          <Link to="/admin/login">Use another account</Link>
        </p>
      </section>
    );
  return <Outlet />;
}
