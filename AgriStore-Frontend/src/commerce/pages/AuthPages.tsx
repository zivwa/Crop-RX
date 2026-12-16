import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signOut,
  type ConfirmationResult,
} from "firebase/auth";
import { auth, firebaseConfigured } from "../services/firebase";
import { useAuth } from "../auth/AuthContext";
import { api, localAuth } from "../services/api";
import { messageFor } from "../services/commerce";
import { Eye, EyeOff } from "lucide-react";

function readable(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";
  if (code === "auth/email-already-in-use")
    return "This email is already registered.";
  if (code === "auth/weak-password") return "Choose a stronger password.";
  if (code === "auth/invalid-email") return "Enter a valid email address.";
  if (code === "auth/invalid-phone-number") return "Enter a valid mobile number with its country code.";
  if (code === "auth/invalid-verification-code") return "That verification code is incorrect. Check the SMS and try again.";
  if (code === "auth/code-expired" || code === "auth/session-expired") return "That code has expired. Request a new verification code.";
  if (code === "auth/captcha-check-failed") return "The security check failed. Please try again.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password")
    return "Email or password is incorrect.";
  if (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request"
  )
    return "Google sign-in was cancelled. You can try again.";
  if (code === "auth/popup-blocked")
    return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
  if (code === "auth/unauthorized-domain")
    return "Google sign-in is not configured for this website domain. Please contact support.";
  if (code === "auth/operation-not-allowed")
    return "This sign-in method is not enabled yet. Please use another method or contact support.";
  if (code === "auth/account-exists-with-different-credential")
    return "An account already uses this email with another sign-in method. Use your original method to log in.";
  if (code === "auth/network-request-failed")
    return "Check your internet connection and try again.";
  if (code === "auth/too-many-requests")
    return "Too many attempts. Please wait a moment before trying again.";
  return "Unable to complete request. Check your details and try again.";
}
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width={20} height={20} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.8 6-15.1Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4.1 1.9-6.8 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.4A20.4 20.4 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.6 27.4a12.3 12.3 0 0 1 0-7.8v-5.4H5.7a20.3 20.3 0 0 0 0 18.6l6.9-5.4Z"
      />
      <path
        fill="#EA4335"
        d="M24 11.2c3 0 5.6 1 7.7 3l5.8-5.7A19.5 19.5 0 0 0 24 3a20.4 20.4 0 0 0-18.3 11.2l6.9 5.4c1.6-4.8 6.1-8.4 11.4-8.4Z"
      />
    </svg>
  );
}
export function AuthForm({ mode }: { mode: "login" | "register" | "reset" }) {
  return localAuth ? (
    <LocalAuthForm mode={mode} />
  ) : (
    <FirebaseAuthForm mode={mode} />
  );
}
function FirebaseAuthForm({ mode }: { mode: "login" | "register" | "reset" }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [showPassword, setShowPassword] = useState(false),
    [name, setName] = useState(""),
    [phone, setPhone] = useState("");
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [working, setWorking] = useState<"email" | "google" | null>(null);
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email"),
    [phoneCode, setPhoneCode] = useState(""),
    [phoneStep, setPhoneStep] = useState<"number" | "code">("number");
  const confirmation = useRef<ConfirmationResult | null>(null),
    verifier = useRef<RecaptchaVerifier | null>(null);
  const navigate = useNavigate(),
    location = useLocation();
  const { refreshRole } = useAuth();
  useEffect(() => () => verifier.current?.clear(), []);
  const finishSignIn = async () => {
    try {
      const role = await refreshRole();
      if(location.pathname === "/admin/login" && role !== "ADMIN") { if(auth) await signOut(auth); setError("This account does not have administrator access."); return; }
      if (
        role === "ADMIN" &&
        !(location.state as { from?: string } | null)?.from
      ) {
        navigate("/admin", { replace: true });
        return;
      }
    } catch {
      setError(
        "You are signed in, but we could not load your account. Check the connection and try again.",
      );
      return;
    }
    const destination = (location.state as { from?: unknown } | null)?.from;
    navigate(
      typeof destination === "string" &&
        destination.startsWith("/") &&
        !destination.startsWith("//")
        ? destination
        : "/account",
      { replace: true },
    );
  };
  const googleSignIn = async () => {
    if (working) return;
    setError("");
    setMessage("");
    if (!firebaseConfigured) {
      setError("Sign-in is not configured yet. Please contact support.");
      return;
    }
    setWorking("google");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      if (!auth) throw new Error("Firebase is not configured");
      await signInWithPopup(auth, provider);
      await finishSignIn();
    } catch (e) {
      setError(readable(e));
    } finally {
      setWorking(null);
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setError("");
    setMessage("");
    setWorking("email");
    try {
      if (!auth) throw new Error("Firebase is not configured");
      if (mode === "reset") {
        await sendPasswordResetEmail(auth, email);
        setMessage(
          "If this email is registered, a reset message will be sent.",
        );
      } else {
        if (mode === "register") {
          const credential = await createUserWithEmailAndPassword(
            auth,
            email,
            password,
          );
          await updateProfile(credential.user, { displayName: name.trim() });
          await api.put("/profile", {name:name.trim(),phone});
        } else {
          await signInWithEmailAndPassword(auth, email, password);
        }
        await finishSignIn();
      }
    } catch (e) {
      setError(readable(e));
    } finally {
      setWorking(null);
    }
  };
  const sendPhoneCode = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setError(""); setMessage("");
    const digits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) { setError("Enter a valid 10-digit mobile number."); return; }
    if (!auth || !firebaseConfigured) { setError("Phone sign-in is not configured yet. Please contact support."); return; }
    setWorking("email");
    try {
      verifier.current?.clear();
      const recaptcha = document.getElementById("phone-recaptcha");
      if (recaptcha) recaptcha.replaceChildren();
      verifier.current = new RecaptchaVerifier(auth, "phone-recaptcha", { size: "normal" });
      confirmation.current = await signInWithPhoneNumber(auth, `+91${digits}`, verifier.current);
      setPhoneStep("code");
      setMessage(`Verification code sent to +91 ${digits}.`);
    } catch (e) {
      setError(readable(e));
      verifier.current?.clear(); verifier.current = null;
    } finally { setWorking(null); }
  };
  const verifyPhoneCode = async (event: FormEvent) => {
    event.preventDefault();
    if (working || !confirmation.current) return;
    setError(""); setMessage(""); setWorking("email");
    try {
      const credential = await confirmation.current.confirm(phoneCode.trim());
      if (mode === "register") {
        await updateProfile(credential.user, { displayName: name.trim() });
        await api.put("/profile", { name: name.trim(), phone: `+91${phone.replace(/\D/g, "")}` });
      }
      await finishSignIn();
    } catch (e) { setError(readable(e)); }
    finally { setWorking(null); }
  };
  const title =
    mode === "login"
      ? (location.pathname === "/admin/login" ? "Administrator login" : "Log in")
      : mode === "register"
        ? "Create your CropRx account"
        : "Reset password";
  return (
    <section className="container auth-panel" aria-labelledby="auth-title">
      <h1 id="auth-title">{title}</h1>
      {mode !== "reset" && location.pathname !== "/admin/login" && <div className="auth-method-switch" role="tablist" aria-label="Sign-in method"><button type="button" role="tab" aria-selected={authMethod === "email"} className={authMethod === "email" ? "selected" : ""} onClick={() => { setAuthMethod("email"); setError(""); setMessage(""); }}>Email</button><button type="button" role="tab" aria-selected={authMethod === "phone"} className={authMethod === "phone" ? "selected" : ""} onClick={() => { setAuthMethod("phone"); setError(""); setMessage(""); }}>Phone number</button></div>}
      <form
        onSubmit={authMethod === "phone" ? (phoneStep === "code" ? verifyPhoneCode : sendPhoneCode) : submit}
        className="auth-form"
        aria-busy={working !== null}
      >
        {mode === "register" && (
          <label>
            Name
            <input
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={working !== null}
              required
            />
          </label>
        )}
        {mode === "register" && authMethod === "email" && <label>Phone number<input type="tel" autoComplete="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={e=>setPhone(e.target.value)} required disabled={working !== null}/></label>}
        {authMethod === "phone" && <label>Mobile number<input type="tel" autoComplete="tel" inputMode="numeric" placeholder="10-digit mobile number" pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={e=>setPhone(e.target.value)} required disabled={working !== null || phoneStep === "code"} /></label>}
        {authMethod === "phone" && phoneStep === "code" && <label>SMS verification code<input type="text" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={phoneCode} onChange={e=>setPhoneCode(e.target.value.replace(/\D/g, ""))} required disabled={working !== null} /></label>}
        {authMethod === "phone" && <div id="phone-recaptcha" className="phone-recaptcha" />}
        {authMethod === "email" && <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={working !== null}
            required
          />
        </label>}
        {authMethod === "email" && mode !== "reset" && (
          <label>
            Password
            <div className="password-input-wrap">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                minLength={mode === "register" ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={working !== null}
                required
              />
              <button
                type="button"
                className="password-visibility-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
        )}
        <button
          disabled={working !== null}
          className="primary-button"
          type="submit"
        >
          {working === "email" ? "Please wait..." : authMethod === "phone" ? (phoneStep === "code" ? "Verify code and continue" : "Send verification code") : title}
        </button>
        {authMethod === "phone" && phoneStep === "code" && <button type="button" className="auth-text-button" onClick={() => { confirmation.current = null; setPhoneStep("number"); setPhoneCode(""); setMessage(""); setError(""); verifier.current?.clear(); verifier.current = null; }} disabled={working !== null}>Change number</button>}
      </form>
      {authMethod === "email" && mode !== "reset" && (
        <>
          <div className="auth-divider">or</div>
          <button
            type="button"
            className="primary-button google-signin"
            onClick={googleSignIn}
            disabled={working !== null}
          >
            <GoogleMark />
            {working === "google"
              ? "Signing in with Google..."
              : "Sign in with Google"}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="auth-error auth-feedback">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="auth-feedback">
          {message}
        </p>
      )}
      <div className="auth-links">
        {mode !== "login" && <Link to="/login">Log in</Link>}
        {mode !== "register" && <Link to="/register">Create an account</Link>}
        {mode !== "reset" && (
          <Link to="/forgot-password">Forgot password?</Link>
        )}
      </div>
    </section>
  );
}
function LocalAuthForm({ mode }: { mode: "login" | "register" | "reset" }) {
  const { acceptSession } = useAuth();
  const navigate = useNavigate(),
    location = useLocation();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false);
  const admin = location.pathname === "/admin/login";
  const title =
    mode === "register"
      ? "Create your account"
      : admin
        ? "Admin login"
        : "Log in";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const { data } = await api.post(
        `/auth/${mode === "register" ? "register" : "login"}`,
        Object.fromEntries(form),
      );
      acceptSession(data);
      if (admin && data.user.role !== "ADMIN") {
        setError("Access denied. This account does not have admin access.");
        return;
      }
      const destination = (location.state as { from?: string } | null)?.from;
      navigate(
        destination?.startsWith("/") && !destination.startsWith("//")
          ? destination
          : data.user.role === "ADMIN"
            ? "/admin"
            : "/account",
        { replace: true },
      );
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  if (mode === "reset")
    return (
      <section className="container auth-panel">
        <h1>Password assistance</h1>
        <p>
          Local development accounts do not send email. Contact the environment
          owner to reset your local account.
        </p>
        <Link to="/login">Return to login</Link>
      </section>
    );
  return (
    <section className="container auth-panel">
      <h1>{title}</h1>
      <p className="environment-note">
        Local development accounts · no real payments
      </p>
      <form className="auth-form" onSubmit={submit} aria-busy={busy}>
        {mode === "register" && (
          <label>
            Name
            <input name="name" autoComplete="name" required maxLength={120} />
          </label>
        )}
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Password
          <div className="password-input-wrap">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              minLength={8}
              maxLength={72}
              required
            />
            <button
              type="button"
              className="password-visibility-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>
        <button className="primary-button" disabled={busy}>
          {busy ? "Please wait…" : title}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
      <div className="auth-links">
        <Link to="/login">Customer login</Link>
        <Link to="/register">Create account</Link>
        <Link to="/admin/login">Admin login</Link>
      </div>
    </section>
  );
}
export function AccountPage() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <section className="container auth-panel">
      <h1>My account</h1>
      <p>Email: {user?.email}</p>
      <p>
        Role: <strong>{role}</strong>
      </p>
      <div className="customer-subnav">
        <Link to="/cart">Shopping cart</Link>
        <Link to="/addresses">Delivery addresses</Link>
      </div>
      {role === "ADMIN" && (
        <p>
          <Link className="primary-button" to="/admin">
            Open admin dashboard
          </Link>
        </p>
      )}
      <button
        className="primary-button"
        onClick={async () => {
          await logout();
          navigate("/login");
        }}
      >
        Log out
      </button>
    </section>
  );
}
