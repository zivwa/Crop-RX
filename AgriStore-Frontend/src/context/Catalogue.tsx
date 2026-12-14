import { useLocation } from "react-router-dom";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "../types";
import { farmingInputs } from "../data/farming-inputs";
import { api, resolveMediaUrl } from "../commerce/services/api";
import { storefrontCategory } from "../lib/placement";
import type {
  Crop,
  Pest,
  Product as ApiProduct,
} from "../commerce/types/catalog";

import type { Brand } from "../commerce/admin/AdminBrands";
import type { DealSlides } from "../commerce/services/dealSlides";

type Category = { id: string; name: string; slug: string; active: boolean };
type StoreSettings = {
  supportPhone?: string;
  contactEmail?: string;
  storeName?: string;
  homeBanners?: DealSlides;
  dealSlides?: DealSlides;
};
const initialContent = {
  loadFailed: false,
  categories: [] as Category[],
  brands: [] as Brand[],
  settings: {} as StoreSettings,
};
const Catalogue = createContext({
  ...initialContent,
  products: [] as Product[],
  byId: new Map<string, ApiProduct>(),
  crops: [] as Crop[],
  pests: [] as Pest[],
  careReady: false,
  ready: false,
});

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [catalogue, setCatalogue] = useState(() => ({
    ...initialContent,
    products: [] as Product[],
    byId: new Map<string, ApiProduct>(),
    crops: [] as Crop[],
    pests: [] as Pest[],
    careReady: false,
    ready: false,
  }));
  const { pathname } = useLocation();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const options = { signal: controller.signal };
      // Promotional content can refresh independently of product pagination.
      void api.get<Brand[]>("/brands", options).then(({ data }) => {
        if (!controller.signal.aborted) setCatalogue(previous => ({ ...previous, brands: data }));
      }).catch(() => {});
      void api.get<{ settings: StoreSettings }>("/store", options).then(({ data }) => {
        if (!controller.signal.aborted) setCatalogue(previous => ({ ...previous, settings: data.settings }));
      }).catch(() => {});
      const [{ data: categories }, cropRecords, pestRecords] =
        await Promise.all([
          api.get<Category[]>("/categories", options),
          api
            .get<Crop[]>("/crops", options)
            .then((response) => response.data)
            .catch(() => null),
          api
            .get<Pest[]>("/pests", options)
            .then((response) => response.data)
            .catch(() => null),
        ]);
      const crops = cropRecords ?? [];
      if (!controller.signal.aborted)
        setCatalogue((previous) => ({
          ...previous,
          categories,
          crops: cropRecords ?? previous.crops,
          pests: pestRecords ?? previous.pests,
          careReady: previous.careReady || (cropRecords !== null && pestRecords !== null),
        }));
      const cropNames = new Map(crops.map(({ slug, name }) => [slug, name]));
      const names = new Map(categories.map(({ id, name }) => [id, name]));
      const byId = new Map<string, ApiProduct>();
      let cursor: string | null = null;
      do {
        const {
          data,
        }: { data: { items: ApiProduct[]; nextCursor: string | null } } =
          await api.get("/products", {
            params: { limit: 50, cursor },
            signal: controller.signal,
          });
        for (const product of data.items) byId.set(product.id, product);
        cursor = data.nextCursor;
      } while (cursor !== null);
      const products: Product[] = [];
      for (const row of byId.values()) {
        const images = (row.imageUrls ?? [])
          .map(resolveMediaUrl)
          .filter(Boolean);
        const variants = row.variants ?? [];
        const packOptions = variants.map((variant) => ({
          pack: variant.packSize,
          price: variant.pricePaise / 100,
          mrp: variant.mrpPaise / 100,
        }));
        const first = packOptions[0];
        const price = first?.price ?? row.pricePaise / 100;
        products.push({
          id: row.id,
          name: row.name,
          subtitle: row.description ?? "",
          brand: row.brand ?? "",
          category: storefrontCategory(row, names),
          farmingInput: row.mainSection === "organic"
            ? farmingInputs.find(({ id }) => id === row.subCategory?.replace("fertilizer", "fertiliser"))?.id
            : undefined,
          crop: (row.cropTags ?? []).map((tag) => cropNames.get(tag) ?? tag),
          price,
          mrp: first?.mrp ?? price,
          pack: first?.pack ?? "Standard",
          packOptions: packOptions.length ? packOptions : undefined,
          image: images[0] ?? "",
          images,
          rating: 0,
          reviews: 0,
          badge: "",
          organic:
            row.classification === "Organic" || row.classification === "Bio",
        });
      }
      if (!controller.signal.aborted)
        setCatalogue(previous => ({
          ...previous,
          products,
          byId,
          categories,
          crops: cropRecords ?? previous.crops,
          pests: pestRecords ?? previous.pests,
          ready: true,
          loadFailed: false,
          careReady: previous.careReady || (cropRecords !== null && pestRecords !== null),
        }));
    }
    let refreshing = false;
    const refresh = () => {
      if (refreshing || controller.signal.aborted) return;
      refreshing = true;
      void load().catch(() => {
        if (!controller.signal.aborted) setCatalogue(previous => ({ ...previous, loadFailed: true }));
      }).finally(() => {
        refreshing = false;
      });
    };
    refresh();
    window.addEventListener("focus", refresh);
    const interval = window.setInterval(() => {
      if (!isAdmin && document.visibilityState === "visible") refresh();
    }, 30_000);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
      window.clearInterval(interval);
    };
  }, [isAdmin]);
  return <Catalogue.Provider value={catalogue}>{children}</Catalogue.Provider>;
}

export function useCatalogue() {
  return useContext(Catalogue);
}
