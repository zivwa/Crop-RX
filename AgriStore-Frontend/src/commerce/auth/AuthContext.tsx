import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { onAuthStateChanged, signOut, type User as FirebaseUser } from "firebase/auth";
import { auth } from "../services/firebase";
import { api, localAuth } from "../services/api";
export type Role = "ADMIN" | "CUSTOMER" | null;
type User = { uid: string; email: string | null; displayName?: string | null };
export type LocalSession = {
  token: string;
  user: { id: string; email: string; name: string; role: Exclude<Role, null> };
};
type AuthState = {
  user: User | null;
  role: Role;
  loading: boolean;
  logout: () => Promise<void>;
  refreshRole: () => Promise<Role>;
  acceptSession: (session: LocalSession) => void;
};
// Sign-in and the Firebase listener can request the same session concurrently.
const pendingRoles = new WeakMap<FirebaseUser, Promise<Exclude<Role, null>>>();
function verifyRole(user: FirebaseUser) {
  const pending = pendingRoles.get(user);
  if (pending) return pending;
  const request = (async () => {
    await user.getIdToken(true);
    for (let attempt = 0; ; attempt++) {
      if (auth?.currentUser !== user) throw new Error("Session changed");
      try {
        const { data } = await api.get("/auth/me", { timeout: 30000 });
        if (auth?.currentUser !== user || (data.id ?? data.uid) !== user.uid ||
            (data.role !== "ADMIN" && data.role !== "CUSTOMER")) {
          throw new Error("Account verification failed");
        }
        return data.role as Exclude<Role, null>;
      } catch (error) {
        const retryable = axios.isAxiosError(error) &&
          (!error.response || [409, 502, 503, 504].includes(error.response.status));
        if (attempt || !retryable) throw error;
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  })().finally(() => pendingRoles.delete(user));
  pendingRoles.set(user, request);
  return request;
}

const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [role, setRole] = useState<Role>(null),
    [loading, setLoading] = useState(true);
  const refreshRole = async (): Promise<Role> => {
    if (localAuth) {
      const { data } = await api.get("/profile");
      setRole(data.role);
      return data.role;
    }
    const current = auth?.currentUser;
    if (!current) return null;
    const verified = await verifyRole(current);
    if (auth?.currentUser !== current) return null;
    setRole(verified);
    return verified;
  };
  const acceptSession = (session: LocalSession) => {
    sessionStorage.setItem("agristore-session", session.token);
    setUser({
      uid: session.user.id,
      email: session.user.email,
      displayName: session.user.name,
    });
    setRole(session.user.role);
  };
  useEffect(() => {
    let active = true;
    const expired = () => {
      sessionStorage.removeItem("agristore-session");
      setUser(null);
      setRole(null);
    };
    window.addEventListener("agristore:unauthorized", expired);
    let unsubscribe = () => {};
    if (localAuth) {
      if (sessionStorage.getItem("agristore-session")) {
        api
          .get("/profile")
          .then(({ data }) => {
            if (active) {
              setUser({
                uid: data.id,
                email: data.email,
                displayName: data.name,
              });
              setRole(data.role);
            }
          })
          .catch(() => {
            if (active) expired();
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      } else setLoading(false);
    } else if (auth) {
      unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        if (!active) return;
        setLoading(true);
        setUser(currentUser);
        setRole(null);
        if (currentUser) {
          try {
            const verified = await verifyRole(currentUser);
            if (active && auth?.currentUser === currentUser) setRole(verified);
          } catch {
            // Keep protected routes closed until a retry succeeds.
          }
          if (auth?.currentUser !== currentUser) return;
        }
        if (active) setLoading(false);
      });
    } else setLoading(false);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("agristore:unauthorized", expired);
    };
  }, []);
  const logout = async () => {
    if (localAuth) {
      try {
        await api.post("/auth/logout");
      } finally {
        sessionStorage.removeItem("agristore-session");
        setUser(null);
        setRole(null);
      }
    } else if (auth) await signOut(auth);
  };
  return (
    <Context.Provider
      value={{ user, role, loading, logout, refreshRole, acceptSession }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}
