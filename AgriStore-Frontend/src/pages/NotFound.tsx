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
export function NotFound() {
  return (
    <main className="standard-page empty-state">
      <Sprout size={52} />
      <h1>We couldn't find that page</h1>
      <p>Head back to CropRx to continue exploring.</p>
      <Link className="button green" to="/">
        Back to Home
      </Link>
    </main>
  );
}
