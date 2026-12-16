import { PlacementFields } from "../components/PlacementFields";
import { matchesPlacement } from "../lib/placement";
import { ResilientImage } from "../components/ResilientImage";
import { useMemo, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  SlidersHorizontal,
  ChevronDown,
  ShieldCheck,
  Truck,
  Headphones,
  RefreshCw,
  CreditCard,
  Grid2X2,
  List,
  Search,
} from "lucide-react";
import { categories, asset } from "../data/catalogue";
import { useCatalogue } from "../context/Catalogue";
import { farmingInputs } from "../data/farming-inputs";
import { collectionProducts, productCollections } from "../data/product-collections";
import { Hero, ProductCard } from "../components/ui";
import { matchesCategory, matchesCrop, matchesStage } from "../lib/catalogue";
export default function Shop({
  kits = false,
  offers = false,
}: {
  kits?: boolean;
  offers?: boolean;
}) {
  const { products, byId, crops, pests } = useCatalogue();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [selectedCrops, setCrops] = useState<string[]>([]),
    [selectedCategories, setCategories] = useState<string[]>([]),
    [priceLimit, setMax] = useState<number | null>(null),
    [sort, setSort] = useState("relevance"),
    [filters, setFilters] = useState(false),
    [list, setList] = useState(false),
    [cropSearch, setCropSearch] = useState("");
  const section = params.get("section") ?? (kits ? "kits" : "");
  const type = params.get("type") ?? "";
  const placementCrop = params.get("placementCrop") ?? "";
  const pest = params.get("pest") ?? "";
  const organic = params.get("organic") === "1";
  const requestedCollection = params.get("collection");
  const collectionKey =
    requestedCollection === "best-selling" || requestedCollection === "trending"
      ? requestedCollection
      : undefined;
  const collection = collectionKey ? productCollections[collectionKey] : undefined;
  const farmingInput = farmingInputs.find(
    ({ id }) => id === params.get("farmingInput"),
  );
  const category = kits
    ? "Crop Kits"
    : params.get("category") || "All Products";
  const query = params.get("q") || "",
    brand = params.get("brand") || "",
    queryCrop = params.get("crop") || "",
    queryStage = params.get("stage") || "";
  const packSize = params.get("pack") ?? "";
  const scopedProducts = useMemo(
    () => (collectionKey ? collectionProducts(collectionKey, products, byId) : products)
        .filter(
          (p) =>
            byId.has(p.id) && !p.demo &&
            ((!section && !type && !placementCrop) ||
              (() => {
                const saved = byId.get(p.id);
                return (
                  !!saved &&
                  matchesPlacement(saved, {
                    section,
                    type,
                    crop: placementCrop,
                    pest: "",
                  })
                );
              })()) &&
            (section ? true : matchesCategory(p, category)) &&
            matchesCrop(p, queryCrop) &&
            matchesStage(p, queryStage) &&
            (!organic || p.organic) &&
            (!offers ||
              p.mrp > p.price ||
              !!byId.get(p.id)?.offerSections?.length) &&
            (!query ||
              (
                p.name +
                " " +
                p.subtitle +
                " " +
                p.category +
                " " +
                p.brand +
                " " +
                p.crop.join(" ")
              )
                .toLowerCase()
                .includes(query.toLowerCase())),
        ),
    [category, section, type, placementCrop, query, queryCrop, queryStage,
      organic, collectionKey, products, byId, offers],
  );

  function countsFor(values: (product: (typeof products)[number]) => string[]) {
    const counts = new Map<string, number>();
    for (const product of scopedProducts) {
      for (const value of new Set(values(product).map((item) => item.trim()).filter(Boolean))) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  }

  const farmingInputIds = new Set(scopedProducts.map((product) => product.farmingInput));
  const cropCounts = countsFor((product) => product.crop);
  const categoryCounts = countsFor((product) => [product.category]);
  const brands = countsFor((product) => [product.brand]);
  const packs = countsFor((product) => product.packOptions?.map(({ pack }) => pack) ?? [product.pack]);
  const pestIds = new Set(scopedProducts.flatMap((product) => byId.get(product.id)?.pestIds ?? []));
  const linkedPests = pests.filter((issue) => pestIds.has(issue.slug) || pestIds.has(issue.id));
  const prices = scopedProducts.map((product) => product.price);
  const lowestPrice = prices.length ? Math.floor(Math.min(...prices)) : 0;
  const highestPrice = prices.length ? Math.ceil(Math.max(...prices)) : 0;
  const maxPrice = priceLimit === null ? highestPrice : Math.max(lowestPrice, Math.min(priceLimit, highestPrice));
  const filtered = scopedProducts.filter((product) =>
    (!farmingInput || product.farmingInput === farmingInput.id) &&
    (!pest || byId.get(product.id)?.pestIds?.includes(pest)) &&
    (!selectedCategories.length || selectedCategories.includes(product.category)) &&
    (!selectedCrops.length || product.crop.some((crop) => selectedCrops.includes(crop))) &&
    (!brand || product.brand.toLowerCase().replace(/[^a-z0-9]/g, "") === brand.toLowerCase().replace(/[^a-z0-9]/g, "")) &&
    (!packSize || (product.packOptions?.map(({ pack }) => pack) ?? [product.pack]).includes(packSize)) &&
    product.price <= maxPrice
  ).sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : 0);

  function selectFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    navigate({ search: next.toString(), hash });
  }

  const toggle = (s: string, values: string[], setter: (v: string[]) => void) =>
    setter(values.includes(s) ? values.filter((x) => x !== s) : [...values, s]);
  function clear() {
    setCrops([]);
    setCategories([]);
    setMax(null);
    setParams({});
  }
  function selectFarmingInput(id: string) {
    const next = new URLSearchParams(params);
    if (id) next.set("farmingInput", id);
    else next.delete("farmingInput");
    navigate({ search: next.toString(), hash });
  }
  return (
    <>
      <Hero
        image="shop-hero"
        label="Shop Agricultural Products — Shop by Farming Goal"
        to="/crop-solutions"
      />
      <main className="shop-layout">
        <aside className={"filters " + (filters ? "open" : "")}>
          <div className="filter-title">
            <h2>Refine Results</h2>
            <button onClick={clear}>Clear All</button>
          </div>
          <details open={!!farmingInput}>
            <summary>
              Farming Input <ChevronDown size={16} />
            </summary>
            <label>
              <input
                type="radio"
                name="farming-input"
                checked={!farmingInput}
                onChange={() => selectFarmingInput("")}
              />
              All farming inputs
            </label>
            {farmingInputs.filter(({ id }) => farmingInputIds.has(id)).map(({ id, label }) => (
              <label key={id}>
                <input
                  type="radio"
                  name="farming-input"
                  checked={farmingInput?.id === id}
                  onChange={() => selectFarmingInput(id)}
                />
                {label}
              </label>
            ))}
          </details>
          <details open>
            <summary>
              Crop <ChevronDown size={16} />
            </summary>
            <div className="filter-search">
              <Search size={14} />
              <input
                aria-label="Search crops"
                placeholder="Search crop..."
                value={cropSearch}
                onChange={(e) => setCropSearch(e.target.value)}
              />
            </div>
            {cropCounts
              .filter(([crop]) => crop.toLowerCase().includes(cropSearch.toLowerCase()))
              .map(([c, count]) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={selectedCrops.includes(c)}
                    onChange={() => toggle(c, selectedCrops, setCrops)}
                  />
                  {c} <span>({count})</span>
                </label>
              ))}
          </details>
          <details open>
            <summary>
              Category <ChevronDown size={16} />
            </summary>
            {categoryCounts.map(([c, count]) => (
              <label key={c}>
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(c)}
                  onChange={() => toggle(c, selectedCategories, setCategories)}
                />
                {c} <span>({count})</span>
              </label>
            ))}
          </details>
          <details>
            <summary>
              Pest / Disease <ChevronDown size={16} />
            </summary>
            {linkedPests.map((issue) => (
              <label key={issue.id}>
                <input type="checkbox" checked={pest === issue.slug} onChange={() => selectFilter("pest", pest === issue.slug ? "" : issue.slug)} />
                {issue.name}
              </label>
            ))}
          </details>
          <details open={!!brand}>
            <summary>
              Brand <ChevronDown size={16} />
            </summary>
            {brands.map(([name]) => (
              <label key={name}>
                <input type="checkbox" checked={brand.toLowerCase() === name.toLowerCase()} onChange={() => selectFilter("brand", brand.toLowerCase() === name.toLowerCase() ? "" : name)} />
                {name}
              </label>
            ))}
          </details>
          {prices.length > 0 && (
          <details open>
            <summary>
              Price Range <ChevronDown size={16} />
            </summary>
            <input
              className="price-range"
              type="range"
              aria-label="Maximum product price"
              min={lowestPrice}
              max={highestPrice}
              disabled={lowestPrice === highestPrice}
              value={maxPrice}
              onChange={(e) => setMax(+e.target.value)}
            />
            <div className="range-values">
              <span>₹{lowestPrice.toLocaleString("en-IN")}</span>—<span>₹{maxPrice.toLocaleString("en-IN")}</span>
            </div>
          </details>
          )}
          <details>
            <summary>
              Pack Size <ChevronDown size={16} />
            </summary>
            {packs.map(([pack]) => (
              <label key={pack}>
                <input type="checkbox" checked={packSize === pack} onChange={() => selectFilter("pack", packSize === pack ? "" : pack)} />
                {pack}
              </label>
            ))}
          </details>
          <label>
            <input
              type="checkbox"
              checked={organic}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                if (e.target.checked) next.set("organic", "1");
                else next.delete("organic");
                setParams(next);
              }}
            />
            Organic products only
          </label>
        </aside>
        <section className="shop-results" id="shop-results">
          <PlacementFields
            value={{ section, type, crop: placementCrop, pest }}
            crops={crops}
            pests={pests}
            filter
            fixedSection={kits}
            onChange={(selection) => {
              const next = new URLSearchParams(params);
              for (const [key, value] of Object.entries({
                section: selection.section,
                type: selection.type,
                placementCrop: selection.crop,
                pest: selection.pest,
              })) {
                if (value) next.set(key, value);
                else next.delete(key);
              }
              setParams(next);
            }}
          />

          <div className="category-tabs">
            {[
              "All Products",
              ...categories.filter(
                (c) =>
                  ![
                    "Disease Control",
                    "Growth Promoters",
                    "Irrigation",
                    "Farm Tools",
                  ].includes(c),
              ),
            ].map((c) => (
              <button
                key={c}
                className={category === c ? "active" : ""}
                onClick={() =>
                  kits
                    ? navigate(
                        c === "All Products"
                          ? "/shop"
                          : "/shop?category=" + encodeURIComponent(c),
                      )
                    : setParams(c === "All Products" ? {} : { category: c })
                }
              >
                {c === "Pest Management" ? "Pesticides" : c}
              </button>
            ))}
          </div>
          <div className="results-toolbar">
            <button
              className="mobile-filter button outline"
              onClick={() => setFilters(!filters)}
            >
              <SlidersHorizontal size={15} />
              Filters
            </button>
            <span>
              {collection && (
                <>
                  <strong>{collection}</strong>
                  {" · "}
                </>
              )}
              {farmingInput && (
                <>
                  <strong>{farmingInput.label}</strong>
                  {" · "}
                </>
              )}
              {queryStage && (
                <>
                  <strong>{queryStage}</strong>
                  {" · "}
                </>
              )}
              {offers ? "Special offers · " : ""}
              {query ? "Search: “" + query + "” · " : ""}
              {filtered.length} {filtered.length === 1 ? "product" : "products"}
            </span>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="relevance">Sort by: Relevance</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
            <button
              className={!list ? "view-button active" : "view-button"}
              aria-label="Grid view"
              onClick={() => setList(false)}
            >
              <Grid2X2 size={17} />
            </button>
            <button
              className={list ? "view-button active" : "view-button"}
              aria-label="List view"
              onClick={() => setList(true)}
            >
              <List size={17} />
            </button>
          </div>
          {filtered.length ? (
            <div
              className={"product-grid shop-grid " + (list ? "list-view" : "")}
            >
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} compare />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={40} />
              <h2>No products match these filters</h2>
              <p>
                Try another farming input, crop, brand, category or price range.
              </p>
              <button className="button green" onClick={clear}>
                Clear filters
              </button>
            </div>
          )}
        </section>
        <aside className="shop-sidebar">
          <section className="why-buy">
            <h2>Why Buy from CropRx?</h2>
            {[
              [
                ShieldCheck,
                "100% Genuine & Verified",
                "Original products with manufacturer details",
              ],
              [
                Headphones,
                "Expert Guidance",
                "Crop & stage wise recommendations",
              ],
              [
                Truck,
                "Pan-India Delivery",
                "Safe & timely delivery to your farm",
              ],
              [RefreshCw, "Easy Returns", "Hassle-free returns as per policy"],
              [CreditCard, "Secure Payments", "UPI, cards, net banking & more"],
            ].map(([Icon, title, desc]) => {
              const I = Icon as typeof ShieldCheck;
              return (
                <div key={title as string}>
                  <I />
                  <span>
                    <b>{title as string}</b>
                    <small>{desc as string}</small>
                  </span>
                </div>
              );
            })}
          </section>
          <section className="expert-help">
            <div>
              <h3>
                <Headphones size={23} />
                Need Help Choosing?
              </h3>
              <p>Talk to our Agri Expert</p>
              <a
                className="button green small"
                href="https://wa.me/918951841657"
                target="_blank"
                rel="noreferrer"
              >
                Chat on WhatsApp
              </a>
            </div>
            <ResilientImage src={asset("expert")} alt="Agri expert" />
          </section>
        </aside>
      </main>
    </>
  );
}
