import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Camera,
  Upload,
  TriangleAlert,
  Sprout,
  CheckCircle,
  CalendarDays,
  Plus,
  Trash2,
  BookOpen,
  PlayCircle,
  Settings,
  UserRound,
  Package,
  ShieldCheck,
} from "lucide-react";
import { asset, products } from "../data/catalogue";
import { Heading, ProductCard } from "../components/ui";
import { useStore } from "../context/Store";
import { readStore, writeStore } from "../services/storage";
export function Account() {
  const [register, setRegister] = useState(false),
    [message, setMessage] = useState("");
  return (
    <main className="standard-page account-page">
      <section className="panel">
        <UserRound size={38} />
        <h1>
          {register ? "Create Your CropRx Account" : "Sign In to CropRx"}
        </h1>
        <p>Manage orders, your farm and saved products.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMessage(
              "Your form is valid. Authentication is awaiting backend integration; you have not been signed in.",
            );
          }}
        >
          {register && (
            <label>
              Full Name
              <input required autoComplete="name" />
            </label>
          )}
          <label>
            Email Address
            <input required type="email" autoComplete="email" />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              minLength={8}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <button className="button green">
            {register ? "Create Account" : "Sign In"}
          </button>
        </form>
        {message && (
          <p role="status" className="info-notice">
            {message}
          </p>
        )}
        <button
          className="text-button"
          onClick={() => {
            setRegister(!register);
            setMessage("");
          }}
        >
          {register
            ? "Already have an account? Sign In"
            : "New to CropRx? Register"}
        </button>
        <p className="muted">Passwords are not stored by this preview.</p>
      </section>
    </main>
  );
}
