import { FooterSocialLinks } from "../components/Footer";
import React, { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Home as HomeIcon,
  CreditCard, Grid2X2, Headphones, Heart, Leaf, List, LockKeyhole, MapPin, Menu,
  Phone, Search, ShieldCheck, ShoppingCart, SlidersHorizontal,
  Sprout, Truck, UserRound,
} from "lucide-react";
import { useCatalogue } from "../context/Catalogue";
import { useStore } from "../context/Store";
import { useAuth } from "../commerce/auth/AuthContext";
import { resolveMediaUrl } from "../commerce/services/api";
import { useResource } from "../commerce/pages/CommercePages";
import { matchesCategory, matchesStage } from "../lib/catalogue";
import { cropKey, matchesPlacement, pestsFor } from "../lib/placement";
import { OrganicFarmingSection, PromotionCarousel } from "../pages/Home";
import { ResilientImage } from "../components/ResilientImage";
import { defaultStages, matchingGuideStages, referenceTimeline, withDayRanges } from "../lib/crop-stages";
import { pestControlData } from "../data/pest-control";
import HeroCarousel from "./components/HeroCarousel";
import { asset, categories, homeCategories, brands, money } from "./data";
import "./storefront.css";

function Logo({ footer = false }) {
  return (
    <Link className="logo" to="/" aria-label="CropRx home">
      <img src="/storefront-assets/croprx-logo.webp" alt="CropRx"
        style={{width:168, height:"auto", background:footer ? "white" : undefined, borderRadius:6}} />
    </Link>
  );
}
function Header() {
  const { cart: guestCart, wishlist } = useStore();
  const { user } = useAuth();
  const serverCart = useResource(user ? "/cart" : null);
  useEffect(() => {
    window.addEventListener("agristore:cart-updated", serverCart.reload);
    return () => window.removeEventListener("agristore:cart-updated", serverCart.reload);
  }, [serverCart.reload]);
  const cartCount = (user ? serverCart.data?.items ?? [] : guestCart)
    .reduce((total, line) => total + (line.quantity ?? line.qty ?? 0), 0);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => setMenu(false), [location]);
  function search(e) {
    e.preventDefault();
    navigate(`/products?q=${encodeURIComponent(query.trim())}`);
  }
  return (
    <header className="site-header">
      <div className="topbar">
        <div className="top-promises">
          <span>
            <Truck />
            Pan-India Delivery
          </span>
          <span>
            <ShieldCheck />
            Genuine & Branded Products
          </span>
          <span>
            <LockKeyhole />
            Secure Payments
          </span>
        </div>
        <div className="top-advice">
          <Sprout />
          <span>Need Crop Advice?</span>
          <Link to="/support">
            Talk to Our Agri Expert
          </Link>
          <a href="tel:+918951841657">
            <Phone /> +91 8951841657
          </a>
        </div>
      </div>
      <div className="main-header">
        <button
          className="mobile-menu icon-button"
          aria-label="Toggle categories"
          onClick={() => setMenu(!menu)}
        >
          <Menu />
        </button>
        <Logo />
        <Link className="delivery-select" to="/addresses"><MapPin /> Delivery address</Link>
        <form className="search-box" onSubmit={search}>
          <Search size={21} />
          <input
            aria-label="Search products"
            placeholder="Search for fertilizers, seeds, pesticides, brands, crops..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="orange-button" type="submit">
            Search
          </button>
        </form>
        <div className="header-actions">
          <Link to="/wishlist" className="header-action" aria-label="Wishlist">
            <span className="action-icon">
              <Heart />
              {wishlist.length > 0 && <i>{wishlist.length}</i>}
            </span>
            <span>Wishlist</span>
          </Link>
          <Link
            to="/cart"
            className="header-action"
            aria-label={`Cart, ${cartCount} products`}
          >
            <span className="action-icon">
              <ShoppingCart />
              <i>{cartCount}</i>
            </span>
            <span>Cart</span>
          </Link>
          <Link className="header-action" to={user ? "/account" : "/login"}>
            <UserRound />
            <span>{user ? "Account" : "Sign In / Register"}</span>
          </Link>
        </div>
      </div>
      <nav
        className={`category-nav ${menu ? "is-open" : ""}`}
        aria-label="Shop categories"
      >
        {homeCategories.map((c) => (
          <Link key={c.slug} to={c.to}>
            <img src={c.navIcon} alt="" />
            <span>{c.name}</span>
          </Link>
        ))}
        <Link to="/products" className="more-nav">
          More <ChevronDown size={14} />
        </Link>
      </nav>
    </header>
  );
}
function Breadcrumb({ items = [] }) {
  return (
    <div className="breadcrumb">
      <Link to="/">
        <HomeIcon size={15} />
        Home
      </Link>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          <ChevronRight size={13} />
          {item.to ? (
            <Link to={item.to}>{item.name}</Link>
          ) : (
            <span>{item.name || item}</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
function SectionTitle({
  children,
  to = "/products",
  link = "View All Products",
  icon = true,
}) {
  return (
    <div className="section-title">
      <h2>
        {icon && <img src={asset("logo-leaf")} alt="" />}
        {children}
      </h2>
      {to && (
        <Link to={to}>
          {link}
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}
function useStorefrontBrands() {
  const { products, ready } = useLiveCatalogue();
  const managed = useResource("/brands");
  const entries = new Map();
  for (const product of products) {
    const name = product.brand.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    entries.set(key, { name, logo: brands.find((item) => item.name.toLowerCase() === key)?.logo });
  }
  for (const { name, imageUrl } of managed.data ?? []) {
    const key = name.toLowerCase();
    entries.set(key, { name, logo: resolveMediaUrl(imageUrl) || entries.get(key)?.logo });
  }
  return {
    entries: [...entries.values()].sort((a, b) => a.name.localeCompare(b.name)),
    uploadedLogos: (managed.data ?? [])
      .map(({ name, imageUrl, placements }) => ({ name, logo: resolveMediaUrl(imageUrl), placements: placements ?? ["top"] }))
      .filter(({ logo }) => logo),
    ready: ready && !managed.loading,
  };
}

function BrandSection({ title = "Top Agricultural Brands", compact = false, placement = "top" }) {
  const { uploadedLogos } = useStorefrontBrands();
  const displayed = uploadedLogos.filter((brand) => brand.placements.includes(placement));
  if (!displayed.length) return null;
  return (
    <section className={`brand-section ${compact ? "compact" : ""}`}>
      <SectionTitle to="/brands" link="View All Brands">{title}</SectionTitle>
      <div className={`brand-grid ${compact ? "seven-brands" : ""}`}>
        {displayed.map(({ name, logo }) => (
          <Link key={name} to={`/products?brand=${encodeURIComponent(name)}`} title={`Shop ${name}`}>
            {logo ? <ResilientImage loading="lazy" src={logo} alt={name} /> : <strong>{name}</strong>}
          </Link>
        ))}
      </div>
    </section>
  );
}
function TrustStrip() {
  return (
    <div className="trust-strip">
      {[
        [
          ShieldCheck,
          <>
            100% Genuine<small>& Branded Products</small>
          </>,
        ],
        [
          Truck,
          <>
            Pan-India<small>Delivery</small>
          </>,
        ],
        [
          CreditCard,
          <>
            Secure<small>Payments</small>
          </>,
        ],
        [
          Headphones,
          <>CropRx<small>Customer support</small></>,
        ],
        [
          Sprout,
          <>
            Farmer<small>Friendly Platform</small>
          </>,
        ],
      ].map(([Icon, text], i) => (
        <div key={i}>
          <Icon />
          <strong>{text}</strong>
        </div>
      ))}
    </div>
  );
}
export function HomePage() {
  const { products } = useLiveCatalogue();
  return (
    <main className="page-container home-page">
      <HeroCarousel />
      <PromotionCarousel />
      <section className="category-section">
        <SectionTitle to="/products" link="View All Categories">
          Shop by Category
        </SectionTitle>
        <div className="shop-category-grid">
          {homeCategories.map((c) => (
            <Link key={c.slug} to={c.to}>
              <img
                src={c.image}
                alt={c.slug === "seeds" ? "Cotton and chilli seed packets" : ""}
              />
              <strong>{c.name}</strong>
            </Link>
          ))}
        </div>
      </section>
      <ProductSection title="Deals of the Day" />
      <PromotionCarousel showClips />
      <ProductSection title="Best Selling" />
      <ProductSection title="Trending" />
      <PestBanner />
      <CropKitBanner />
      <CropSection />
      <ProductSection title="Seeds" />
      <BrandSection title="Seeds Brands" placement="seeds" compact />
      <OrganicFarmingSection />
      <ProductSection title="Organic and Natural Farming Kit" />
      <ProductSection title="Pesticides" />
      <BrandSection title="Pesticides Brands" placement="pesticides" compact />
      {[
        "Fertilizers",
        "Crop Nutrition",
        "Disease Control",
        "Growth Promoters",
        "Crop Kits",
      ].map((t) => (
        <React.Fragment key={t}>
          {t === "Growth Promoters" && <GrowthPromoterBanner />}
          <ProductSection title={t} />
        </React.Fragment>
      ))}
      <BrandSection />
      <TrustStrip />
      <section className="product-section more-products">
        <SectionTitle to="/products" link="Browse All Products">
          More Products
        </SectionTitle>
        <div className="six-products">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

    </main>
  );
}
function GrowthPromoterBanner() {
  return (
    <Link
      className="growth-promoter-banner"
      to="/products?collection=Growth%20Promoters"
      aria-label="Shop Growth Promoters"
    >
      <div className="growth-promoter-banner-copy">
        <h2>
          Healthy growth.
          <br />
          Stronger crops.
        </h2>
        <p>Explore growth promoters and nutrition for your crop.</p>
        <span className="orange-button">
          Shop Growth Promoters <ArrowRight size={17} />
        </span>
      </div>
      <img
        src="/storefront-assets/growth-promoters-category-hd.png"
        alt="Healthy green seedling growing in rich soil"
        loading="lazy"
      />
    </Link>
  );
}
function PestBanner() {
  return (
    <section className="pest-section">
      <Link
        to="/pest-control"
        aria-label="Open Pest Control"
        className="desktop-pest-banner"
      >
        <img
          src={asset("pest-banner")}
          alt="Pest Control for your crops. Choose a crop to compare signs of pests and disease in the field. Cotton pests, Chilli pests and Paddy pests."
        />
      </Link>
      <div className="mobile-pest-banner">
        <div className="pest-banner-copy">
          <h2>
            Pest Control
            <br />
            for your crops
          </h2>
          <p>
            Choose a crop to compare signs of pests and disease in the field.
          </p>
          <Link className="orange-button" to="/pest-control">
            Open Pest Control <ArrowRight size={13} />
          </Link>
        </div>
        <div className="pest-banner-photos">
          {["Cotton", "Chilli", "Paddy"].map((c) => (
            <Link key={c} to={`/pest-control?crop=${c}`}>
              <img src={asset(c.toLowerCase() + "-crop")} alt={`${c} crop`} />
              <span>
                {c} pests <ArrowRight size={11} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
function CropKitBanner() {
  return (
    <section className="crop-kit-feature">
      <Link to="/crop-kit" aria-label="Open Crop Kit">
        <img
          className="desktop-kit-banner"
          src={asset("crop-kit-banner")}
          alt="Crop Kit. Weekly crop-wise care recommendations, from seed to harvest."
        />
        <div className="mobile-kit-banner">
          <img
            src={asset("growth-stages")}
            alt="Seven stages of crop growth from seed to mature plant"
          />
          <div>
            <h2>CROP KIT</h2>
            <p>
              Weekly crop-wise
              <br />
              care recommendations
            </p>
          </div>
          <Sprout size={22} />
        </div>
      </Link>
    </section>
  );
}
export function StorefrontLayout() {
  return (
    <div className="new-storefront">
      <a className="skip-link" href="#storefront-main">Skip to content</a>
      <Header />
      <div id="storefront-main"><Outlet /></div>
      <footer className="footer-main">
        <div className="footer-brand">
          <Logo footer />
          <p>Seeds, crop nutrition and farm inputs.</p>
          <FooterSocialLinks includeYouTube={false} />
        </div>
        {[
          ["Shop", [["All Products", "/products"], ["Seeds", "/category/seeds"], ["Crop Kits", "/crop-kit"]]],
          ["Help", [["Contact us", "/support"], ["Orders", "/my-orders"], ["Store policies", "/policies"]]],
          ["CropRx", [["About us", "/about"], ["Account", "/account"], ["Admin", "/admin"]]],
        ].map(([title, links]) => (
          <div key={title} className="footer-column">
            <h3>{title}</h3>
            {links.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}
          </div>
        ))}
      </footer>
    </div>
  );
}

const collectionIds = {
  "Deals of the Day": "deals-of-the-day",
  "Best Selling": "best-selling",
  "Trending": "trending",
  "best-selling": "best-selling",
  trending: "trending",
};

function useLiveCatalogue() {
  const catalogue = useCatalogue();
  return {
    ...catalogue,
    products: catalogue.products.filter(({ id }) => catalogue.byId.has(id)),
  };
}

function inCollection(product, name, byId) {
  if (Object.hasOwn(collectionIds, name)) {
    return byId.get(product.id)?.offerSections?.includes(collectionIds[name]);
  }
  if (name === "Pesticides") return matchesCategory(product, "Pest Management");
  if (name === "Organic and Natural Farming Kit") return byId.get(product.id)?.mainSection === "organic";
  return matchesCategory(product, name);
}

function ProductCard({ product }) {
  const { add, wishlist, wish } = useStore();
  const packs = product.packOptions?.length ? product.packOptions : [product];
  const [selection, setSelection] = useState("");
  const pack = packs.find((item) => item.pack === selection) ?? packs[0];
  const discount = pack.mrp > pack.price ? Math.round((1 - pack.price / pack.mrp) * 100) : 0;
  const saved = wishlist.includes(product.id);
  return (
    <article className="product-card vertical">
      {discount > 0 && <span className="discount-badge">{discount}% OFF</span>}
      <button
        className={`wish-button${saved ? " saved" : ""}`}
        type="button"
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        onClick={() => wish(product.id)}
      ><Heart size={18} fill={saved ? "currentColor" : "none"} /></button>
      <Link className="product-image" to={`/product/${encodeURIComponent(product.id)}`}>
        <ResilientImage src={product.image} alt={product.name} loading="lazy" />
      </Link>
      <div className="product-info">
        <Link className="product-name" to={`/product/${encodeURIComponent(product.id)}`}>{product.name}</Link>
        {product.brand && <p>{product.brand}</p>}
        <label className="storefront-pack">
          Pack
          <select value={pack.pack} onChange={(event) => setSelection(event.target.value)}>
            {packs.map((item) => <option key={item.pack} value={item.pack}>{item.pack}</option>)}
          </select>
        </label>
        <div className="price">
          <strong>{money(pack.price)}</strong>
          {discount > 0 && <del>{money(pack.mrp)}</del>}
        </div>
        <button className="orange-button add-button" onClick={() => void add(product, 1, pack.pack, pack.price)}>
          <ShoppingCart size={15} /> Add to Cart
        </button>
      </div>
    </article>
  );
}

function ProductSection({ title }) {
  const { products, byId, ready } = useLiveCatalogue();
  const items = products.filter((product) => inCollection(product, title, byId));
  return (
    <section className="product-section">
      <SectionTitle to={`/products?collection=${encodeURIComponent(title)}`}>{title}</SectionTitle>
      {items.length ? (
        <div className="six-products">{items.slice(0, 6).map((product) => <ProductCard key={product.id} product={product} />)}</div>
      ) : <p>{ready ? "No products in this collection yet." : "Loading catalogue…"}</p>}
    </section>
  );
}

function CropSection() {
  const { crops } = useCatalogue();
  return (
    <section className="category-section">
      <SectionTitle to="/crop-solutions">Shop by Crop</SectionTitle>
      <div className="shop-category-grid">
        {crops.map((crop) => (
          <Link to={`/products?crop=${encodeURIComponent(crop.slug)}`} key={crop.id}>
            <ResilientImage src={resolveMediaUrl(crop.imageUrl)} alt="" loading="lazy" />
            <strong>{crop.name}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function BrandsPage() {
  const { entries, ready } = useStorefrontBrands();
  return (
    <main className="page-container secondary-page">
      <Breadcrumb items={["Agricultural Brands"]} />
      <SectionTitle>Agricultural Brands</SectionTitle>
      <section className="brand-directory">
        {entries.map(({ name, logo }) => (
          <Link key={name} to={`/products?brand=${encodeURIComponent(name)}`}>
            {logo && <ResilientImage src={logo} alt="" loading="lazy" />}
            <h2>{name}</h2><span>Shop products <ArrowRight size={16} /></span>
          </Link>
        ))}
      </section>
      {!entries.length && <p>{ready ? "No brands listed yet." : "Loading catalogue…"}</p>}
    </main>
  );
}

export function CatalogPage({ kits = false, offers = false }) {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { products, byId, ready } = useLiveCatalogue();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [cropFilter, setCropFilter] = useState("");
  const [packFilter, setPackFilter] = useState("");
  const [priceLimit, setPriceLimit] = useState(null);
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(1);
  const [view, setView] = useState("grid");
  const routeKey = slug + params.toString();
  useEffect(() => {
    setCategoryFilter("");
    setBrandFilter("");
    setCropFilter("");
    setPackFilter("");
    setPriceLimit(null);
    setPage(1);
  }, [routeKey]);

  const category = kits ? "Crop Kits" : params.get("category") ??
    (slug === "pesticides" ? "Pest Management" : categories.find((item) => item.slug === slug)?.name ??
      (slug ? slug.replaceAll("-", " ") : ""));
  const query = params.get("q")?.trim();
  const collection = params.get("collection");
  const brand = params.get("brand");
  const crop = params.get("crop");
  const placement = {
    section: params.get("section") ?? (kits ? "kits" : ""),
    type: params.get("type") ?? "",
    crop: params.get("placementCrop") ?? "",
    pest: params.get("pest") ?? "",
  };
  const normal = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const options = products.filter((product) => {
    const saved = byId.get(product.id);
    return (!category || matchesCategory(product, category) || normal(product.category) === normal(category)) &&
      (!collection || inCollection(product, collection, byId)) &&
      (!brand || normal(product.brand) === normal(brand)) &&
      (!crop || [...product.crop, ...(saved.cropTags ?? [])].some((item) => cropKey(item) === cropKey(crop))) &&
      (!query || [product.name, product.subtitle, product.category, product.brand, ...product.crop].join(" ").toLowerCase().includes(query.toLowerCase())) &&
      matchesPlacement(saved, placement) &&
      (!params.get("farmingInput") || product.farmingInput === params.get("farmingInput")) &&
      (!params.get("stage") || (saved.details?.cropStageId ? saved.details.cropStageId === params.get("stage") : matchesStage(product, params.get("stage")))) &&
      (params.get("organic") !== "1" || product.organic || saved.mainSection === "organic") &&
      (!offers || product.mrp > product.price || saved.offerSections?.length);
  });
  const packNames = (product) => product.packOptions?.map(({ pack }) => pack) ?? [product.pack];
  const cropNames = (product) => product.crop;
  const values = (selector) => [...new Set(options.flatMap(selector).filter(Boolean))].sort();
  const highest = options.reduce((max, product) => Math.max(max, Math.ceil(product.price)), 0);
  const list = options.filter((product) =>
    (!categoryFilter || product.category === categoryFilter) &&
    (!brandFilter || product.brand === brandFilter) &&
    (!cropFilter || cropNames(product).includes(cropFilter)) &&
    (!packFilter || packNames(product).includes(packFilter)) &&
    (priceLimit === null || product.price <= priceLimit),
  ).sort((a,b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : 0);
  const pages = Math.max(1, Math.ceil(list.length / 12));
  const currentPage = Math.min(page, pages);
  const title = category || collection || (query ? `Search results for “${query}”` : "All Products");
  function facet(label, items, value, change) {
    if (!items.length) return null;
    return (
      <label className="storefront-facet">
        {label}
        <select value={value} onChange={(event) => { change(event.target.value); setPage(1); }}>
          <option value="">All</option>
          {items.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
    );
  }
  return (
    <main className="page-container catalog-page">
      <img className="catalog-banner" src={asset(slug === "fertilizers" ? "fertilizer-hero-hd" : "catalog-hero-hd")} alt="" />
      <Breadcrumb items={[title]} />
      <div className="catalog-layout">
        <aside className={`filters ${filtersOpen ? "show-filters" : ""}`} aria-label="Product filters">
          <div className="filters-title"><strong>Refine Results</strong><button className="close-filters" onClick={() => setFiltersOpen(false)}>Close</button></div>
          {facet("Category", values((product) => [product.category]), categoryFilter, setCategoryFilter)}
          {facet("Brand", values((product) => [product.brand]), brandFilter, setBrandFilter)}
          {facet("Crop", values(cropNames), cropFilter, setCropFilter)}
          {facet("Pack Size", values(packNames), packFilter, setPackFilter)}
          {highest > 0 && <label className="storefront-facet">Maximum price {money(priceLimit ?? highest)}
            <input type="range" min={0} max={highest} value={priceLimit ?? highest} onChange={(event) => { setPriceLimit(Number(event.target.value)); setPage(1); }} />
          </label>}
          <button className="outline-button clear-filters" onClick={() => {
            setCategoryFilter(""); setBrandFilter(""); setCropFilter(""); setPackFilter(""); setPriceLimit(null); setPage(1); setFiltersOpen(false);
          }}>Clear filters</button>
        </aside>
        <div className="catalog-content" id="shop-results">
          <div className="catalog-toolbar">
            <div className="catalog-result-heading"><h1>{title}</h1>{ready && <span>{list.length} products</span>}</div>
            <button className="mobile-filter-button outline-button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={16} /> Filters</button>
            <div className="sort-controls">
              <label htmlFor="storefront-sort">Sort by</label>
              <select id="storefront-sort" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
                <option value="relevance">Relevance</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option>
              </select>
              <div className="view-buttons">
                <button aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><Grid2X2 size={18} /></button>
                <button aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={18} /></button>
              </div>
            </div>
          </div>
          {!ready && <p role="status">Loading catalogue…</p>}
          {ready && !list.length && <div className="empty-state"><h2>No products found</h2><Link to="/products" className="orange-button">Browse all products</Link></div>}
          <div className={`catalog-grid vertical-grid ${view === "list" ? "list-view" : ""}`}>
            {list.slice((currentPage - 1) * 12, currentPage * 12).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
          {pages > 1 && <nav className="pagination" aria-label="Product pages">
            <button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} /></button>
            <span>Page {currentPage} of {pages}</span>
            <button aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={16} /></button>
          </nav>}
        </div>
      </div>
    </main>
  );
}

export function CropExplorerPage({ kits = false }) {
  const { crops, pests, products, byId, careReady, ready } = useLiveCatalogue();
  const [params, setParams] = useSearchParams();
  const cropId = params.get("placementCrop") || params.get("crop") || "rice";
  const crop = crops.find((item) => cropKey(item.slug) === cropKey(cropId)) ?? crops[0];
  const title = kits ? "Crop Kits" : "Pest Control";

  function update(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { preventScrollReset: true });
  }

  if (!crop) {
    return <main className="page-container"><h1>{title}</h1><p role="status">{careReady ? "No crops are listed yet." : "Loading crops…"}</p></main>;
  }
  const reference = pestControlData.crops.find((item) => cropKey(item.id) === cropKey(crop.slug));
  const referenceStages = reference?.stages ?? [];
  const stages = crop.stages != null
    ? withDayRanges(crop.stages).map((item) => ({
        ...item,
        image: resolveMediaUrl(item.imageUrl),
        days: `Days ${item.startDay}–${item.endDay}`,
        guideIds: matchingGuideStages(crop.slug, item, referenceStages),
      }))
    : kits
      ? (referenceTimeline(crop.slug) ?? defaultStages).map((item, index, timeline) => ({
          ...item,
          image: resolveMediaUrl(item.image.startsWith("/") ? item.image : "/assets/" + item.image + ".webp"),
          days: item.endDay ? `Days ${(timeline[index - 1]?.endDay ?? 0) + 1}–${item.endDay}` : "",
          guideIds: matchingGuideStages(crop.slug, item, referenceStages),
        }))
      : referenceStages.map((item) => ({ id: item.id, name: item.name[0], guideIds: [item.id] }));
  const stage = stages.find((item) => item.id === params.get("stage")) ?? (kits ? stages[0] : undefined);
  const guideIds = stage?.guideIds ?? [];
  const issues = pestsFor(crop.slug, pests).map((item) => {
    const referenceIssue = pestControlData.issues.find((guide) =>
      guide.crop === reference?.id &&
      (guide.id === item.slug || guide.id.endsWith("-" + item.slug)),
    );
    return { ...item, referenceIssue };
  }).filter(({ referenceIssue }) =>
    !guideIds.length || !referenceIssue?.stages.length ||
    referenceIssue.stages.some((id) => guideIds.includes(id)),
  );
  const requested = params.get("pest") || params.get("issue");
  const issue = issues.find((item) => item.slug === requested || item.referenceIssue?.id === requested) ?? issues[0];
  const matching = products.filter((product) => {
    const saved = byId.get(product.id);
    if (!matchesPlacement(saved, {
      section: kits ? "kits" : "pest",
      type: "",
      crop: crop.slug,
      pest: kits ? "" : issue?.slug ?? "",
    })) return false;
    if (!kits) return !!issue;
    return !!stage && (saved.details?.cropStageId
      ? saved.details.cropStageId === stage.id
      : matchesStage(product, stage.catalogueStage ?? stage.name));
  });
  return (
    <main className={`page-container ${kits ? "crop-kit-page" : "pest-explorer-page"}`}>
      <Breadcrumb items={[title]} />
      <div className="pest-page-heading"><h1>{title}</h1><Link className="outline-button" to="/support">Ask an Expert</Link></div>
      <section className="panel pest-explorer">
        <div className="crop-kit-crops" aria-label="Choose a crop" role="group">
          {crops.map((item) => (
            <button key={item.id} className={`pest-crop-option ${item.id === crop.id ? "is-selected" : ""}`}
              aria-pressed={item.id === crop.id} onClick={() => update({ crop: item.slug, placementCrop: null, stage: null, pest: null, issue: null })}>
              <ResilientImage src={resolveMediaUrl(item.imageUrl)} alt="" />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        {kits ? (
          <section className="crop-kit-timeline-panel">
            <h2>Growth stages</h2>
            <div className="crop-kit-timeline">
              {stages.map((item) => (
                <button key={item.id} className={`crop-kit-stage ${item.id === stage?.id ? "is-selected" : ""}`}
                  aria-pressed={item.id === stage?.id} onClick={() => update({ stage: item.id, pest: null, issue: null })}>
                  <ResilientImage src={item.image} alt="" />
                  <span className="crop-kit-stage-name">{item.name}</span>
                  {item.days && <span className="crop-kit-stage-days">{item.days}</span>}
                </button>
              ))}
            </div>
            {!stages.length && <p>No growth stages have been added for this crop.</p>}
          </section>
        ) : stages.length > 0 && (
          <label className="storefront-facet">Growth stage
            <select value={stage?.id ?? ""} onChange={(event) => update({ stage: event.target.value, issue: null, pest: null })}>
              <option value="">All stages</option>
              {stages.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        <div className="storefront-guide-grid">
          <div>
            <h2>Explore pests and diseases</h2>
            {[false, true].map((disease) => {
              const entries = issues.filter((item) => (item.kind === "disease") === disease);
              return (
                <div key={String(disease)} className="pest-issue-row">
                  <h3>{disease ? "Diseases" : "Pests"}</h3>
                  {entries.length ? (
                    <div className="pest-issue-options">
                      {entries.map((item) => (
                        <button key={item.id} className={`pest-issue-option ${item.slug === issue?.slug ? "is-selected" : ""}`}
                          aria-pressed={item.slug === issue?.slug} onClick={() => update({ pest: null, issue: item.slug })}>
                          <ResilientImage src={resolveMediaUrl(item.imageUrl)} alt="" />
                          <span>{item.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : <p>No guides for this selection.</p>}
                </div>
              );
            })}
          </div>
          {issue && <aside className="pest-detail" aria-live="polite">
            <ResilientImage src={resolveMediaUrl(issue.imageUrl)} alt={issue.name} />
            <h2>{issue.name}</h2>
            {issue.symptoms && <p>{issue.symptoms}</p>}
            {issue.description && <p>{issue.description}</p>}
          </aside>}
        </div>
      </section>
      <section className="product-section">
        <SectionTitle to={kits ? "/crop-kits" : `/products?section=pest&placementCrop=${encodeURIComponent(crop.slug)}&pest=${encodeURIComponent(issue?.slug ?? "")}`}>
          {kits ? "Stage-specific kits" : "Solutions"}
        </SectionTitle>
        {matching.length ? <div className="six-products">{matching.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          : <p>{ready ? "No products match this selection yet." : "Loading catalogue…"}</p>}
      </section>
      <ProductSection title="Best Selling" />
      <ProductSection title="Trending" />
    </main>
  );
}
