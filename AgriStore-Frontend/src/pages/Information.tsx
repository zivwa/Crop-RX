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
export function Information() {
  const { pathname } = useLocation();
  const app = pathname === "/app",
    policies = pathname === "/policies";
  return (
    <main className="standard-page">
      <Heading>
        {app
          ? "Get the CropRx App"
          : policies
            ? "Policies & Information"
            : "About CropRx"}
      </Heading>
      <section className="panel">
        <h1>
          {app
            ? "Your farm companion, on the go"
            : policies
              ? "Policy content awaiting approval"
              : "Better Crops. Healthier Tomorrow."}
        </h1>
        <p>
          {app
            ? "The reference includes Google Play and App Store badges. App listing links must be supplied before launch."
            : policies
              ? "Shipping, returns, privacy, refund and terms documents must be approved by the business before this frontend is launched. No draft policy is represented here as an active agreement."
              : "CropRx brings farm inputs, crop guidance and tools into one place. This frontend follows the client supplied design references."}
        </p>
        <Link className="button green" to="/support">
          Contact CropRx
        </Link>
      </section>
    </main>
  );
}
