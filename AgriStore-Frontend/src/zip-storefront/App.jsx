import { useAuth } from "../commerce/auth/AuthContext";
import { customerApi, customerError } from "../commerce/customer/api";
import { guestCart, setGuestCart } from "../commerce/services/commerce";
import { matchesCategory, matchesStage } from "../lib/catalogue";
import { matchesPlacement } from "../lib/placement";
import { useCatalogue } from "../context/Catalogue";
import { farmingInputs } from "../data/farming-inputs";
import "./styles.css";
import "./crop-rx-refresh.css";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Outlet,
  Navigate,
  Link,
  useNavigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Truck,
  ShieldCheck,
  LockKeyhole,
  RotateCw,
  Headphones,
  Phone,
  MapPin,
  Search,
  Heart,
  ShoppingCart,
  UserRound,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Sprout,
  Leaf,
  Grid2X2,
  List,
  SlidersHorizontal,
  X,
  Plus,
  Minus,
  Trash2,
  Star,
  Check,
  Tag,
  Gift,
  Home as HomeIcon,
  Package,
  CreditCard,
  Award,
  Menu,
  Sun,
  MessageCircle,
  CircleHelp,
  CheckCircle2,
  LogOut,
} from "lucide-react";
import HeroCarousel from "./components/HeroCarousel";
import ProductGallery from "./components/ProductGallery";
import PestExplorer from "./components/PestExplorer";
import { managedKitCrop } from "./crop-kit-data";
import CropKitExplorer from "./components/CropKitExplorer";
import FarmingAdviceBanner from "./components/FarmingAdviceBanner";
import photoCredits from "../../public/storefront-assets/pests/sources.json";
import { asset, homeCategories as artwork, money } from "./data";
import { resolveMediaUrl } from "../commerce/services/api";
import { ResilientImage } from "../components/ResilientImage";

const Store = createContext(null);
const useStore = () => useContext(Store);
function useSaved(key, initial) {
  const [v, setV] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v]);
  return [v, setV];
}
function StoreProvider({ children }) {
  const catalogue = useCatalogue();
  const { user } = useAuth();
  const products = catalogue.products.filter(({ id }) => catalogue.byId.has(id)).map((product) => {
    const record = catalogue.byId.get(product.id);
    return {
      ...product,
      description: record.details?.tagline || product.subtitle || "",
      overview: record.description,
      details: record.details,
      record,
      categoryNames: catalogue.categories.filter(c => record.categoryIds?.includes(c.id)).map(c => c.name),
      size: product.pack,
      crop: product.crop.join(", "),
      crops: product.crop,
      discount: product.mrp > product.price ? Math.round(100 * (1 - product.price / product.mrp)) : 0,
    };
  });
  const categories = artwork.flatMap(({ name, slug, image, navIcon }) => {
    const id = slug === "nutrition" ? "nutrients" : slug;
    const category = catalogue.categories.find(c => c.active !== false && (c.id === id || c.slug === id));
    if (!category) return [];
    const route = category.slug || category.id;
    return [{ ...category, name, slug: route, image, navIcon, to: "/category/" + encodeURIComponent(route) }];
  });
  const byId = (key) => {
    const [id, sku] = key.split("::");
    const product = products.find(item => item.id === id);
    if (!product || !sku) return product;
    const variant = product.record.variants?.find(item => item.sku === sku);
    return variant && {
      ...product,
      size: variant.packSize,
      price: variant.pricePaise / 100,
      mrp: variant.mrpPaise / 100,
      discount: variant.mrpPaise > variant.pricePaise
        ? Math.round(100 * (1 - variant.pricePaise / variant.mrpPaise)) : 0,
    };
  };
  const [savedCart, setCart] = useState(() => guestCart().map(({ product, quantity }) => ({ id: product.id, qty: quantity })));
  useEffect(() => {
    if (!user) return;
    let active = true;
    customerApi.cart().then(({ items }) => {
      if (active) setCart(items.map(({ productId, quantity }) => ({ id: productId, qty: quantity })));
    }).catch(() => {});
    return () => { active = false; };
  }, [user]);
  const cart = savedCart.filter(({ id }) => byId(id));
  const [wishlist, setWishlist] = useSaved(`agristore-live-wishlist:${user?.uid ?? "guest"}`, []);
  const [address, setAddress] = useSaved(`agristore-delivery-preview:${user?.uid ?? "guest"}`, {
    name: "",
    phone: "",
    street: "",
    city: "",
    pin: "",
  });

  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 3200);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function add(id, qty = 1) {
    const first = byId(id)?.record.variants?.[0];
    if (!id.includes("::") && first) id += "::" + first.sku;
    const view = byId(id);
    const product = view && { ...view.record, id, pricePaise: Math.round(view.price * 100) };
    if (!product) {
      setToast("This pack is unavailable. Choose another size.");
      return false;
    }
    try {
      if (user) {
        const { items } = await customerApi.add(id, qty);
        setCart(items.map(({ productId, quantity }) => ({ id: productId, qty: quantity })));
      } else {
        const lines = guestCart();
        const quantity = (lines.find((line) => line.product.id === id)?.quantity ?? 0) + qty;
        if (quantity > 99) throw new Error("Maximum 99 per cart line.");
        setGuestCart([...lines.filter((line) => line.product.id !== id), { product, quantity }]);
        setCart([...cart.filter((line) => line.id !== id), { id, qty: quantity }]);
      }
      setToast(`${product.name} added to your cart`);
      return true;
    } catch (error) {
      setToast(customerError(error));
      return false;
    }
  }
  function updateGuestCart(lines) {
    setGuestCart(lines.map(({ id, qty }) => ({ product: { ...byId(id).record, id, pricePaise: Math.round(byId(id).price * 100) }, quantity: qty })));
    setCart(lines);
  }
  function quantity(id, delta) {
    updateGuestCart(cart.map((line) => line.id === id
      ? { ...line, qty: Math.max(1, Math.min(99, line.qty + delta)) }
      : line));
  }
  function toggleWish(id) {
    setWishlist((w) =>
      w.includes(id) ? w.filter((x) => x !== id) : [...w, id],
    );
  }
  return (
    <Store.Provider
      value={{
        products,
        categories,
        catalogueReady: catalogue.ready,
        byId,
        cart,
        setCart: (update) => updateGuestCart(update(cart)),
        wishlist,
        toggleWish,
        address,
        setAddress,
        user,
        modal,
        setModal,
        toast,
        setToast,
        add,
        quantity,
      }}
    >
      {children}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <Modal />
    </Store.Provider>
  );
}
function Logo({ footer = false }) {
  return (
    <Link className={`logo croprx-logo${footer ? " croprx-logo-footer" : ""}`} to="/" aria-label="CropRx home">
      {footer ? (
        <span className="footer-logo-mark">
          <img src={asset("croprx-logo")} width="300" height="84" alt="CropRx" />
          <img className="footer-logo-accent" src={asset("croprx-logo")} width="300" height="84" alt="" aria-hidden="true" />
        </span>
      ) : (
        <img src={asset("croprx-logo")} width="300" height="84" alt="CropRx" />
      )}
      <small>Better Inputs. Higher Yields.</small>
    </Link>
  );
}
function Header() {
  const { categories, cart, wishlist, address, user, setModal } = useStore();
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
        <button
          className="delivery-select"
          onClick={() => setModal("location")}
        >
          <MapPin />
          <span>
            <small>Deliver to</small>
            <strong>
              {address.pin ? `${address.city} – ${address.pin}` : "Set location"}
            </strong>
          </span>
          <ChevronDown size={14} />
        </button>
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
        <button className="weather" onClick={() => setModal("weather")}>
          <Sun />
          <span>
            <strong>{address.city}</strong>
            <small>
              Forecast unavailable
            </small>
          </span>
          <ChevronDown size={14} />
        </button>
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
            aria-label={`Cart, ${cart.length} products`}
          >
            <span className="action-icon">
              <ShoppingCart />
              <i>{cart.length}</i>
            </span>
            <span>Cart</span>
          </Link>
          <button className="header-action" onClick={() => navigate(user ? "/account" : "/login")}>
            <UserRound />
            <span>{user ? (user.displayName?.split(" ")[0] || "Account") : "Sign In / Register"}</span>
          </button>
        </div>
      </div>
      <nav
        className={`category-nav ${menu ? "is-open" : ""}`}
        aria-label="Shop categories"
      >
        {categories.map((c) => (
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
function WishButton({ id }) {
  const { wishlist, toggleWish } = useStore();
  return (
    <button
      className={`wish-button ${wishlist.includes(id) ? "saved" : ""}`}
      aria-label={
        wishlist.includes(id) ? "Remove from wishlist" : "Save to wishlist"
      }
      aria-pressed={wishlist.includes(id)}
      onClick={() => toggleWish(id)}
    >
      <Heart size={20} />
    </button>
  );
}
function ProductCard({ product: p, vertical = false, promotion }) {
  const { add } = useStore();
  const variants = (p.record.variants || []).map(v => ({
    ...p, id: p.id + "::" + v.sku, size: v.packSize,
    price: v.pricePaise / 100, mrp: v.mrpPaise / 100,
    discount: v.mrpPaise ? Math.round(100 * (1 - v.pricePaise / v.mrpPaise)) : 0,
  }));
  if (!variants.length) variants.push(p);
  const [selectedId, setSelectedId] = useState("");
  const selected = variants.find(v => v.id === selectedId) || variants[0];
  return (
    <article
      className={`product-card reference-product-card ${vertical ? "vertical" : ""}`}
    >
      {selected.discount > 0 && <span className="discount-badge">{selected.discount}% OFF</span>}
      <WishButton id={p.id} />
      <Link
        className={`reference-card-media ${promotion ? "has-promotion" : ""}`}
        to={`/product/${p.id}`}
      >
        <img
          loading="lazy"
          src={p.image || asset("logo-leaf")}
          alt={selected.name}
        />
        {selected.reviews > 0 && <span
          className="reference-card-rating"
          aria-label={`Rated ${selected.rating} out of 5 from ${selected.reviews} ratings`}
        >
          {selected.rating}
          <Star size={11} fill="currentColor" />
          <i />
          {selected.reviews.toLocaleString("en-IN")}
        </span>}
        {promotion && (
          <span className="reference-card-promotion">
            {promotion}
            <Star size={11} fill="currentColor" />
          </span>
        )}
      </Link>
      <div className="reference-card-details">
        <Link
          className="reference-card-name"
          to={`/product/${p.id}`}
          title={selected.name}
        >
          {selected.name}
        </Link>
        <div className="reference-card-price">
          <strong>{money(selected.price)}</strong>
          {selected.mrp > selected.price && <del>{money(selected.mrp)}</del>}
        </div>
        <label className="reference-card-size">
          <span>Size</span>
          <span className="reference-card-select">
            <select
              aria-label={`Size for ${p.name}`}
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {variants.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.size}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <button
          className="add-button reference-card-add"
          onClick={() => add(selected.id)}
        >
          Add to Cart
        </button>
      </div>
    </article>
  );
}
const offerCollections = {
  "Deals of the Day": "deals-of-the-day",
  "Best Selling": "best-selling",
  Trending: "trending",
  "Season-wise": "season-wise",
  "Most Sold": "most-sold",
};
function productsInCollection(products, title) {
  const offer = offerCollections[title];
  return products.filter((product) => {
    if (offer) return product.record.offerSections?.includes(offer);
    if (title === "Organic and Natural Farming Kit") return product.record.mainSection === "organic";
    return matchesCatalogCategory(product, title);
  });
}
function ProductSection({ title, items, to, preview = false }) {
  const { categories, products, byId } = useStore();
  items = (items ?? productsInCollection(products, title).map(({ id }) => id)).filter(byId);
  if (preview) items = items.slice(0, 6);
  if (!items.length) return null;
  let category =
    title === "Deals of the Day"
      ? ""
      : categories.find((c) => c.name === title)?.slug;
  return (
    <section className="product-section">
      <SectionTitle
        to={
          to ||
          (category
            ? `/category/${category}`
            : `/products?collection=${encodeURIComponent(title)}`)
        }
      >
        {title}
      </SectionTitle>
      <div className="six-products">
        {items.map((id, i) => (
          <ProductCard key={id + i} product={byId(id)} />
        ))}
      </div>
    </section>
  );
}
function OrganicInputsSection() {
  const { products } = useStore();
  const items = productsInCollection(products, "Organic and Natural Farming Kit");
  const { settings } = useCatalogue();
  const topics = settings.organicTopics ?? farmingInputs;
  return (
    <section className="product-section organic-inputs-feature" aria-label="Organic and Natural Farming Kit">
      <SectionTitle to="/category/organic-inputs">Organic and Natural Farming Kit</SectionTitle>
      <div className="organic-input-tiles">
        {topics.map(({ id, label, imageUrl }) => (
          <Link key={id} to={`/category/organic-inputs?farmingInput=${id}`}>
            <img src={imageUrl ? resolveMediaUrl(imageUrl) : `/assets/farming-${id}.webp`} alt="" width="744" height="496" loading="lazy" />
            <span><strong>{label}</strong><ArrowRight size={17} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
      {items.length > 0 && (
        <div className="six-products">
          {items.slice(0, 6).map(product => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </section>
  );
}

function BrandSection({ title = "Top Agricultural Brands", compact = false, placement = "top" }) {
  const brands = useCatalogue().brands.filter(b => (b.placements ?? ["top"]).includes(placement));
  if (!brands.length) return null;
  return (
    <section className={`brand-section ${compact ? "compact" : ""}`}>
      <SectionTitle to="/brands" link="View All Brands">
        {title}
      </SectionTitle>
      <div className={`brand-grid ${compact ? "seven-brands" : ""}`}>
        {brands.map((b) => (
          <Link
            key={b.name}
            to={`/products?brand=${encodeURIComponent(b.name)}`}
            title={`Shop ${b.name}`}
          >
            {b.imageUrl ? <ResilientImage src={resolveMediaUrl(b.imageUrl)} alt={b.name} /> : b.name}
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
          Award,
          <>
            Crop Care<small>Guidance</small>
          </>,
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
function AdviceBanners() {
  const { setModal } = useStore();
  return (
    <div className="advice-banners croprx-campaigns">
      <button className="farm-campaign" onClick={() => setModal("expert")} aria-label="Get crop care guidance">
        <img src={asset("croprx-growing")} alt="Farmer holding a healthy young plant and rich soil in a thriving vegetable field" loading="lazy" />
        <span className="campaign-copy">
          <strong>Good care.<br />Better growth.</strong>
          <span>Crop nutrition, protection and care for every stage.</span>
          <span className="campaign-action">Explore crop guidance <ArrowRight size={17} /></span>
        </span>
      </button>
      <button className="app-campaign" onClick={() => setModal("app")} aria-label="Explore the CropRx app">
        <img src={asset("croprx-app")} alt="CropRx app on a phone beside green agricultural fields" loading="lazy" />
        <span className="campaign-copy">
          <span className="campaign-wordmark"><img src={asset("croprx-logo")} alt="CropRx" /></span>
          <strong>Your farm.<br />In your pocket.</strong>
          <span>Shop inputs and follow your crop’s journey.</span>
          <span className="campaign-action">Explore the app <ArrowRight size={17} /></span>
        </span>
      </button>
    </div>
  );
}
function Footer() {
  const { categories, setModal, setToast } = useStore();
  const { settings } = useCatalogue();
  const columns = [
    [
      "Shop",
      "All Products",
      ...categories.slice(0, 5).map(category => category.name),
    ],
    [
      "Solutions",
      "Crop Kits",
      "By Crop",
      "By Season",
      "Crop Nutrition",
    ],
    [
      "Support",
      "Help Center / FAQs",
      "Order Tracking",
      "Shipping & Delivery",
      "Contact Us",
    ],
    [
      "Company",
      "About Us",
      "Our Promise",
      "Partner With Us",
      "Careers",
      "Blogs & Farming Tips",
    ],
  ];
  return (
    <footer>
      <div className="footer-main">
        <div className="footer-brand">
          <Logo footer />
          <p>
            A trusted online platform for fertilizers, seeds,
            <br />
            pesticides, crop nutrition and complete farm inputs.
            <br />
            Grow better, with CropRx.
          </p>
        </div>
        {columns.map((col) => (
          <div className="footer-column" key={col[0]}>
            <h3>{col[0]}</h3>
            {col.slice(1).map((t) => {
              const c = categories.find(c => c.name === t);
              const destinations = {
                "Crop Kits": "/crop-kit",
                "By Season": "/offers?season=current",
                "Crop Nutrition": "/products?collection=Crop%20Nutrition",
                "Order Tracking": "/my-orders",
                "Contact Us": "/support",
              };
              return (
                <Link
                  key={t}
                  to={
                    destinations[t] ?? (c
                      ? `/category/${c.slug}`
                      : t === "All Products"
                        ? "/products"
                        : t === "By Crop"
                          ? "/crops"
                          : `/information/${t.toLowerCase().replaceAll(" ", "-").replaceAll("/", "")}`)
                  }
                >
                  {t}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="footer-social">
          <h3>Stay Connected</h3>
          <div>
            {[
              ["Facebook", "facebook"],
              ["Instagram", "instagram"],
              ["YouTube", "youtube"],
            ].map(([name, slug]) => (
              <button
                key={slug}
                onClick={() =>
                  setToast("CropRx social channels are coming soon")
                }
                aria-label={name}
              >
                <img src={`/storefront-assets/social/${slug}.svg`} alt="" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} {settings.storeName || "CropRx"}. All Rights Reserved.<span>|</span>
        <Link to="/information/privacy-policy">Privacy Policy</Link>
        <span>|</span>
        <Link to="/information/terms-&-conditions">Terms & Conditions</Link>
        <span>|</span>
        <Link to="/information/refund-policy">Refund Policy</Link>
        <span>|</span>
        <Link to="/information/image-credits">Image credits</Link>
      </div>
      <div className="footer-wave" />
    </footer>
  );
}
const productFeedBanners = {
  12: {
    image: "product-nature",
    to: "/crop-kit",
    title: "Care for every crop stage",
    action: "Explore Crop Kits",
  },
  30: {
    image: "fertilizer-hero-hd",
    to: "/products?collection=Crop%20Nutrition",
    title: "Crop Nutrition",
    action: "Browse Crop Nutrition",
  },
  48: {
    image: "croprx-hero",
    to: "/pest-control",
    title: "Pest Control for your crops",
    action: "Explore Pest Control",
  },
};

function HomePage() {
  const { settings, ready, loadFailed } = useCatalogue();
  const { categories, products } = useStore();
  return (
    <main className="page-container home-page">
      <HeroCarousel banners={settings.homeBanners} />
      {loadFailed && !ready && <p role="alert">Unable to reach the catalogue. Retrying automatically…</p>}
      <section className="category-section">
        <SectionTitle to="/products" link="View All Categories">
          Shop by Category
        </SectionTitle>
        <div className="shop-category-grid">
          {categories.map((c) => (
            <Link key={c.slug} to={c.to}>
              <img
                src={c.image}
                alt=""
              />
              <strong>{c.name}</strong>
            </Link>
          ))}
        </div>
      </section>
      <PestBanner />
      <ProductSection title="Deals of the Day" preview />
      <CropKitBanner />
      <CropSection />
      <ProductSection title="Seeds" preview />
      <BrandSection title="Seeds Brands" placement="seeds" compact />
      <OrganicInputsSection />
      <ProductSection title="Pesticides" preview />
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
          <ProductSection title={t} preview />
        </React.Fragment>
      ))}
      {["Best Selling", "Trending", "Season-wise", "Most Sold"].map(title => (
        <ProductSection key={title} title={title} preview />
      ))}
      <BrandSection />
      <TrustStrip />
      <section className="product-section more-products">
        <SectionTitle to="/products" link="Browse All Products">
          More Products
        </SectionTitle>
        <div className="six-products">
          {products.map((product, index) => {
            const banner = productFeedBanners[index];
            return (
              <React.Fragment key={product.id}>
                {banner && (
                  <Link className="product-feed-banner" to={banner.to}>
                    <img src={asset(banner.image)} alt="" loading="lazy" />
                    <div className="product-feed-banner-copy">
                      <h3>{banner.title}</h3>
                      <span>{banner.action} <ArrowRight size={16} aria-hidden="true" /></span>
                    </div>
                  </Link>
                )}
                <ProductCard product={product} />
              </React.Fragment>
            );
          })}
        </div>
      </section>
      <AdviceBanners />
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
function cropsForSection(crops, section) {
  return crops.filter(crop => !crop.displayIn || crop.displayIn === "both" || crop.displayIn === section);
}

function PestBanner() {
  const { crops: allCrops } = useCatalogue();
  const crops = cropsForSection(allCrops, "pest-control");
  return (
    <section className="pest-section">
      <Link
        to="/pest-control"
        aria-label="Open Pest Control"
        className="desktop-pest-banner"
      >
        <img
          src={asset("pest-banner")}
          alt="Pest Control for your crops. Choose a crop to compare signs of pests and disease in the field. "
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
          {crops.filter(c => c.imageUrl).slice(0, 3).map(c => (
            <Link key={c.id} to={`/pest-control?crop=${encodeURIComponent(c.slug)}`}>
              <img src={resolveMediaUrl(c.imageUrl)} alt="" />
              <span>
                {c.name} pests <ArrowRight size={11} />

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
      <Link
        className="crop-kit-promo"
        to="/crop-kit"
        aria-label="Open Crop Kit"
      >
        <div className="crop-kit-promo-copy">
          <h2>CROP KIT</h2>
          <p>
            Crop-stage-wise care
            <br />
            from sowing to harvest
          </p>
        </div>
        <img
          className="crop-kit-promo-stages"
          src={asset("crop-kit-stages-hd")}
          alt="Six protected tomato growth stages, from seedling to ripe tomatoes and harvest"
          loading="lazy"
        />
      </Link>
    </section>
  );
}

function CropSection({ full = false }) {
  const track = useRef(null);
  const [edges, setEdges] = useState([true, true]);
  function measure() {
    const el = track.current;
    if (el) setEdges([el.scrollLeft < 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 1]);
  }
  function slide(direction) {
    const el = track.current;
    el.scrollBy({left: direction * el.clientWidth, behavior: "smooth"});
  }
  const { crops } = useCatalogue();
  useEffect(() => {
    if (!track.current || full) return;
    const observer = new ResizeObserver(measure);
    observer.observe(track.current);
    measure();
    return () => observer.disconnect();
  }, [crops.length, full]);
  if (!crops.length) return null;
  return (
    <section className="crop-section">
      <SectionTitle to={full ? null : "/crops"} link="View All Crops">
        Shop by Crop
      </SectionTitle>
      <div className="crop-window">
      <div ref={track} onScroll={full ? undefined : measure} className={full ? "crop-grid" : "crop-grid crop-track"}>
        {crops.map((crop) => {
          const query = `?crop=${encodeURIComponent(crop.slug)}`;
          const kitUrl = `/crop-kit${query}`;
          const pestUrl = `/pest-control${query}`;
          const pestOnly = crop.displayIn === "pest-control";
          return (
            <div className="shop-crop-card" key={crop.id}>
              <Link to={pestOnly ? pestUrl : kitUrl}>
                <ResilientImage loading="lazy" src={resolveMediaUrl(crop.imageUrl)} alt="" />
                <strong>{crop.name}</strong>
              </Link>
            </div>
          );
        })}
      </div>
      {!full && !(edges[0] && edges[1]) && <>
        <button className="crop-arrow previous" aria-label="Previous crops" disabled={edges[0]} onClick={()=>slide(-1)}><ChevronLeft size={18}/></button>
        <button className="crop-arrow next" aria-label="Next crops" disabled={edges[1]} onClick={()=>slide(1)}><ChevronRight size={18}/></button>
      </>}
      </div>
    </section>
  );
}

function titleFromSlug(slug) {
  return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function brandMatches(value, selected) {
  const normalize = text => text.trim().replace(/\s+/g, " ").toLowerCase();
  const target = normalize(selected);
  return normalize(value) === target || value.split(",").some(part =>
    normalize(part) === target || (target === "pi industries" && normalize(part) === "pi"));
}
function matchesCatalogCategory(product, name) {
  if (name === "Nutrition") {
    return product.record.categoryIds?.includes("nutrients") || ["Nutrients", "Crop Nutrition"].includes(product.category);
  }
  if (product.categoryNames.includes(name)) return true;
  if (name === "Pesticides") return matchesCategory(product, "Crop Protection");
  if (name === "Organic Inputs") return product.record.mainSection === "organic" || matchesCategory(product, name);
  return matchesCategory(product, name);
}

function CatalogPage() {
  const { categories, products, catalogueReady } = useStore();
  const navigate = useNavigate();
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState([]);
  const { crops, loadFailed } = useCatalogue();
  const { pathname } = useLocation();
  const [brand, setBrand] = useState(
    params.get("brand") ? [params.get("brand")] : [],
  );
  const ceiling = Math.max(1, ...products.map(p => p.price));
  const [priceLimit, setMaxPrice] = useState(null);
  const maxPrice = priceLimit ?? ceiling;
  const [sort, setSort] = useState("popular");
  const [view, setView] = useState("grid");
  const [brandQuery, setBrandQuery] = useState("");
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);
  const loadMoreRef = useRef(null);
  const category = categories.find((c) => c.slug === slug);
  const q = params.get("q") || "";
  const crop = params.get("crop");
  const collection = params.get("collection") || (pathname === "/offers"
    ? params.has("season") ? "Season-wise" : "Deals of the Day"
    : pathname === "/crop-kits" ? "Crop Kits" : null);
  const farmingInput = farmingInputs.find(({ id }) => id === params.get("farmingInput"));
  const [expanded, setExpanded] = useState({
    Categories: true,
    Brand: true,
    "Price Range": true,
    Crop: false,
    Formulation: false,
  });
  useEffect(() => {
    setSelected([]);

    setBrand(params.get("brand") ? [params.get("brand")] : []);
    setMaxPrice(null);
  }, [slug, params.toString()]);
  const list = useMemo(() => {
    let list = products.filter(
      (p) =>
        (!slug || matchesCatalogCategory(p, category?.name ?? titleFromSlug(slug))) &&

        (!selected.length || selected.some((name) => matchesCatalogCategory(p, name))) &&
        (!brand.length || brand.some(name => brandMatches(p.brand, name))) &&
        (!farmingInput || p.farmingInput === farmingInput.id ||
          p.record.subCategory?.replace("fertilizer", "fertiliser") === farmingInput.id) &&
        p.price <= maxPrice &&
        (!q ||
          `${p.name} ${p.description} ${p.brand} ${p.category} ${p.crop}`
            .toLowerCase()
            .includes(q.toLowerCase())),
    );
    if (collection) list = productsInCollection(list, collection);
    if (crop) list = list.filter(p => p.record.cropTags?.includes(crop) || p.crops.includes(crop));

    return [...list].sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : sort === "discount"
              ? b.discount - a.discount
              : 0,
    );
  }, [
    products,
    category,
    slug,
    selected,
    brand,
    maxPrice,
    q,
    sort,
    collection,
    crop,
    farmingInput,
  ]);
  const shown = list.slice(0, visibleCount);
  const hasMore = shown.length < list.length;
  const filterState = JSON.stringify([slug, params.toString(), selected, brand, maxPrice, sort]);
  const previousFilterState = useRef(filterState);
  useEffect(() => {
    setVisibleCount(10);
    if (previousFilterState.current !== filterState) {
      previousFilterState.current = filterState;
      document.querySelector(".catalog-content")?.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }, [filterState]);
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore) return;
    if (!("IntersectionObserver" in window)) {
      setVisibleCount(list.length);
      return;
    }
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (active && entries.some(entry => entry.isIntersecting)) {
        active = false;
        observer.disconnect();
        setVisibleCount(count => Math.min(count + 10, list.length));
      }
    }, { rootMargin: "240px 0px" });
    observer.observe(sentinel);
    return () => { active = false; observer.disconnect(); };
  }, [hasMore, visibleCount, list.length, filterState]);
  const title =
    farmingInput?.label || category?.name || (slug && titleFromSlug(slug)) ||
    (q
      ? `Search results for “${q}”`
      : crop
        ? `${crop} Crop Essentials`
        : collection || "All Products");
  function toggle(value, state, set) {
    set(
      state.includes(value)
        ? state.filter((x) => x !== value)
        : [...state, value],
    );
  }
  function clear() {

    setSelected([]);
    setBrand([]);
    setMaxPrice(null);
    setBrandQuery("");
    setParams({});
  }
  function group(name, children) {
    return (
      <div className="filter-group">
        <button
          className="filter-heading"
          onClick={() => setExpanded((e) => ({ ...e, [name]: !e[name] }))}
        >
          {name}
          <ChevronDown size={16} className={expanded[name] ? "rotated" : ""} />
        </button>
        {expanded[name] && <div className="filter-options">{children}</div>}
      </div>
    );
  }
  return (
    <main
      className={`page-container catalog-page ${category ? "category-catalog" : ""}`}
    >
      {category?.slug === "fertilizers" ? (
        <img
          className="catalog-banner fertilizer-banner"
          src={asset("fertilizer-hero-hd")}
          alt="Fertilizers. Nourish your crops for higher yields."
        />
      ) : category?.slug === "crop-kits" ? (
        <Link to="/crops">
          <img
            className="catalog-banner"
            src={asset("crop-kit-banner")}
            alt="Crop Kit. Crop-stage-wise care recommendations, from sowing to harvest."
          />
        </Link>
      ) : (
        <img
          className="catalog-banner all-products-banner"
          src={asset("catalog-hero-hd")}
          alt="Crop & Farming Inputs. Essential inputs, tools and solutions for healthier crops and higher yields."
        />
      )}
      <Breadcrumb items={[{ name: category?.name || "All Categories" }]} />
      {!category && (
        <div className="catalog-categories">
          <Link className={!selected.length ? "active" : ""} to="/products">
            <Grid2X2 />
            <span>
              All Products{catalogueReady && <small>({products.length})</small>}
            </span>
          </Link>
          {categories.map((c) => (
            <Link key={c.slug} to={c.to}>
              <img src={c.image} alt="" />
              <span>{c.name}</span>
            </Link>
          ))}
        </div>
      )}
      {category && (
        <h1 className="category-page-heading">
          <img src={asset("logo-leaf")} alt="" />
          {title}
          <span>({list.length} Products)</span>
        </h1>
      )}
      <div className="catalog-layout">
        <aside className={`filters ${filtersOpen ? "show-filters" : ""}`}>
          <div className="filters-title">
            <strong>
              <SlidersHorizontal size={18} />
              Filter Products
            </strong>
            <button onClick={clear}>Clear All</button>
            <button
              className="close-filters icon-button"
              aria-label="Close filters"
              onClick={() => setFiltersOpen(false)}
            >
              <X />
            </button>
          </div>
          {group(
            "Categories",
            categories.map((c) => (
                  <label key={c.slug}>
                    <input
                      type="checkbox"
                      checked={
                        category ? c.slug === slug : selected.includes(c.name)
                      }
                      onChange={() =>
                        category
                          ? navigate(`/category/${c.slug}`)
                          : toggle(c.name, selected, setSelected)
                      }
                    />
                    <span>{c.name}</span>
                    {catalogueReady && <small>({products.filter((product) => matchesCatalogCategory(product, c.name)).length})</small>}
                  </label>
                )),
          )}
          {group(
            "Brand",
            <>
              <div className="brand-search">
                <Search size={15} />
                <input
                  aria-label="Search brands"
                  placeholder="Search brand..."
                  value={brandQuery}
                  onChange={(e) => setBrandQuery(e.target.value)}
                />
              </div>
              {[...new Set(products.map((p) => p.brand))]
                .filter((b) =>
                  b.toLowerCase().includes(brandQuery.toLowerCase()),
                )
                .slice(0, showAllBrands || brandQuery ? 99 : 5)
                .map((b) => (
                  <label key={b}>
                    <input
                      type="checkbox"
                      checked={brand.includes(b)}
                      onChange={() => toggle(b, brand, setBrand)}
                    />
                    <span>{b}</span>
                    <small>
                      ({products.filter((p) => brandMatches(p.brand, b)).length})
                    </small>
                  </label>
                ))}
              {!brandQuery && (
                <button
                  className="show-more-brands"
                  onClick={() => setShowAllBrands(!showAllBrands)}
                >
                  {showAllBrands ? "− Show Less" : "+ See More"}
                </button>
              )}
            </>,
          )}
          {group(
            "Price Range",
            <>
              <input
                aria-label="Maximum price"
                className="price-range"
                type="range"
                min="0"
                max={ceiling}
                step="1"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(+e.target.value);
                              }}
              />
              <div className="range-labels">
                <span>₹0</span>
                <span>
                  {money(maxPrice)}

                </span>
              </div>
            </>,
          )}
          {category &&
            group(
              "Crop",
              crops.map((c) => (
                <Link
                  className="crop-filter"
                  key={c.id}
                  to={`/products?crop=${encodeURIComponent(c.slug)}`}
                >
                  {c.name}

                  <ChevronRight size={13} />
                </Link>
              )),
            )}
          {category &&
            group(
              "Formulation",
              <p className="filter-help">
                Choose a product to view its complete formulation and
                specifications.
              </p>,
            )}
          <button className="outline-button clear-filters" onClick={clear}>
            <RotateCw size={16} />
            Clear All Filters
          </button>
        </aside>
        <div className="catalog-content">
          <div className="catalog-toolbar">
            <div className="catalog-result-heading">
              <h1>{category ? "All " + category.name : title}</h1>
              <span>({list.length} Products)</span>
            </div>
            <button
              className="mobile-filter-button outline-button"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>
            <div className="sort-controls">
              <label htmlFor="sort">Sort by:</label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                              }}
              >
                <option value="popular">Popularity</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
                <option value="discount">Best Discount</option>
              </select>
              <div className="view-buttons">
                <button
                  aria-label="Grid view"
                  className={view === "grid" ? "active" : ""}
                  onClick={() => setView("grid")}
                >
                  <Grid2X2 size={18} />
                </button>
                <button
                  aria-label="List view"
                  className={view === "list" ? "active" : ""}
                  onClick={() => setView("list")}
                >
                  <List size={20} />
                </button>
              </div>
            </div>
          </div>
          {(selected.length > 0 ||
            brand.length > 0 ||
            farmingInput ||
            crop ||
            q) && (
            <div className="active-filters">
              {[
                ...selected,
                ...brand,
                farmingInput?.label,
                crop,
                q,
              ]
                .filter(Boolean)
                .map((x) => (
                  <span key={x}>{x}</span>
                ))}
              <button onClick={clear}>Clear all</button>
            </div>
          )}
          {!catalogueReady ? (
            <p role="status">{loadFailed ? "Could not load the catalogue. Retrying automatically…" : "Loading products…"}</p>
          ) : shown.length ? (
            <div
              className={`catalog-grid ${category ? "vertical-grid" : ""} ${view === "list" ? "list-view" : ""}`}
            >
              {shown.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  vertical={!!category && view !== "list"}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={42} />
              <h2>No products found</h2>
              <p>
                Try another search or clear your filters to see more farm
                inputs.
              </p>
              <button className="orange-button" onClick={clear}>
                Clear Filters
              </button>
            </div>
          )}
          {catalogueReady && <div className="catalog-scroll-status" role="status" aria-live="polite">
            Showing {shown.length} of {list.length} products
          </div>}
          {hasMore && <div className="catalog-load-sentinel" ref={loadMoreRef} aria-hidden="true" />}

          <ExpertBanner />
        </div>
      </div>
      <TrustStrip />
    </main>
  );
}
function ExpertBanner() {
  return (
    <Link className="wide-advice catalog-nature-banner" to="/crop-kit" aria-label="Explore Crop Kits">
      <img src={asset("product-nature")} alt="Lush green rice fields in warm morning light" loading="lazy" />
      <span className="catalog-nature-copy">
        <strong>Care for every crop.</strong>
        <span>Explore Crop Kits <ArrowRight size={14} /></span>
      </span>
    </Link>
  );
}

function Quantity({ value, onMinus, onPlus }) {
  return (
    <div className="quantity-control">
      <button
        aria-label="Decrease quantity"
        onClick={onMinus}
        disabled={value <= 1}
      >
        <Minus size={15} />
      </button>
      <span>{value}</span>
      <button
        aria-label="Increase quantity"
        onClick={onPlus}
        disabled={value >= 99}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
function ProductFaqChips({ faqs, selected, onSelect }) {
  if (!faqs.length) return null;
  return (
    <div className="full-tab product-faqs">
      <div className="product-faq-questions" role="group" aria-label="Frequently asked questions">
        {faqs.map(({ heading }, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={selected === index}
            onClick={() => onSelect(index)}
          >
            {heading}
          </button>
        ))}
      </div>
    </div>
  );
}

function ProductBenefits({ highlights = [] }) {
  const icons = [Leaf, Sprout, Award, ShieldCheck];
  const items = highlights.filter(item => item.heading || item.description).slice(0, 4);
  if (!items.length) return null;
  return (
    <div className="product-benefits" aria-label="Key product highlights">
      {items.map(({ heading, description }, index) => {
        const Icon = icons[index];
        return (
          <span key={index} title={description} aria-label={[heading, description].filter(Boolean).join(": ")}>
            <Icon />
            {heading || description}
          </span>
        );
      })}
    </div>
  );
}
function ProductPage() {
  const { categories, byId, products, catalogueReady } = useStore();
  const { loadFailed } = useCatalogue();
  const { id } = useParams();
  const baseProduct = byId(id);
  const [selectedSku, setSelectedSku] = useState("");
  const selectedKey = baseProduct?.record.variants?.some(v => v.sku === selectedSku)
    ? `${baseProduct.id}::${selectedSku}` : id;
  const p = byId(selectedKey);
  const { add, setModal, address } = useStore();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState("Specifications");
  const [selectedFaq, setSelectedFaq] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    setQty(1);
    setSelectedSku("");
    setTab("Specifications");
    setSelectedFaq(null);
  }, [id]);
  if (!p) return <main className="page-container"><p>{loadFailed ? "Could not load this product. Please refresh." : catalogueReady ? "Product unavailable." : "Loading product…"}</p></main>;
  const categoryLink = categories.find(c => c.name === p.category || p.record.categoryIds?.includes(c.id))?.to ?? "/products";
  const photos = p.images?.length ? p.images : [p.image || asset("logo-leaf")];
  const tabs = [
    "Product Description",
    "How to Use",
    "Specifications",
    "Reviews",
    "FAQs",
  ];
  return (
    <main className="page-container product-page">
      <Breadcrumb
        items={[
          {
            name: p.category,
            to: categoryLink,
          },
          { name: p.name },
        ]}
      />
      <div className="product-detail-layout">
        <ProductGallery key={p.id} product={p} photos={photos} wishButton={<WishButton id={p.id} />} />
        <div className="product-buy-panel">
            <div className="brand-verified product-brand-badges">
              {p.brand && <span>{p.brand}</span>}
              <small className="product-verified-badge">
                <CheckCircle2 size={13} aria-hidden="true" />
                Verified
              </small>
              <small className="product-catalog-detail">
                {[p.category, p.size].filter(Boolean).join(" · ") || p.name}
              </small>
            </div>
          <h1>{p.name} ({p.size})</h1>
          {p.description && <p className="product-intro">{p.description}</p>}

          <ProductBenefits highlights={p.record.benefits} />
          {p.record.variants?.length > 0 && (
            <div className="product-pack-options" role="group" aria-label="Available pack sizes">
              <strong>Pack size</strong>
              <div className="product-pack-buttons">
                {p.record.variants.map((variant, index) => (
                  <button
                    key={variant.sku}
                    type="button"
                    aria-pressed={selectedSku ? selectedSku === variant.sku : index === 0}
                    onClick={() => { setSelectedSku(variant.sku); setQty(1); }}
                  >
                    {variant.packSize}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="detail-price">
            <strong>{money(p.price)}</strong>
            {p.mrp > p.price && <del>{money(p.mrp)}</del>}
            {p.discount > 0 && <span>{p.discount}% OFF</span>}
          </div>
          <p className="tax-note">Inclusive of all taxes</p>
          <div className="buy-quantity">
            <strong>Quantity:</strong>
            <Quantity
              value={qty}
              onMinus={() => setQty(Math.max(1, qty - 1))}
              onPlus={() => setQty(Math.min(99, qty + 1))}
            />

          </div>
          <div className="buy-buttons">
            <button className="outline-button" onClick={() => add(selectedKey, qty)}>
              <ShoppingCart />
              Add to Cart
            </button>
            <button
              className="orange-button"
              onClick={async () => {
                if (await add(selectedKey, qty)) navigate("/cart");
              }}
            >
              ϟ Buy Now
            </button>
          </div>

        </div>
        <aside className="product-detail-aside">
          <div className="delivery-panel panel">
            <h2>
              <Truck />
              Delivery Information
            </h2>
            <div>
              <MapPin size={18} />
              Deliver to:{" "}
              <strong>
                {address.pin ? `${address.city} – ${address.pin}` : "Set location"}
              </strong>
              <button onClick={() => setModal("location")}>Change</button>
            </div>
            <p>
              <Truck />
              <span>
                <strong>Delivery options are calculated at checkout</strong>
              </span>
            </p>
          </div>
          <img
            className="why-buy-image"
            src={asset("product-trust-croprx")}
            alt="Why buy from CropRx? Genuine and branded products and Pan-India delivery."
          />
          <Link className="expert-image product-nature-banner" to="/crop-kit">
            <img
              src={asset("product-nature")}
              alt=""
            />
            <div className="product-nature-copy">
              <strong>Care for every crop stage</strong>
              <span>Explore Crop Kits <ArrowRight size={16} aria-hidden="true" /></span>
            </div>
          </Link>
        </aside>
      </div>
      <section className="product-tabs">
        <ProductFaqChips
          faqs={p.details?.faqs ?? []}
          selected={tab === "FAQs" ? selectedFaq : null}
          onSelect={(index) => {
            setSelectedFaq(index);
            setTab("FAQs");
          }}
        />
        <div className="tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? "active" : ""}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="tab-content" role="tabpanel">
          {tab === "Product Description" ? (
            <>
              <div>
                <h2>About the Product</h2>
                <p>{p.overview || p.description}</p>
                {p.details?.howItWorks && <p>{p.details.howItWorks}</p>}
              </div>
              <div>
                <h2>Key Highlights</h2>
                {(p.record.benefits ?? []).map(({ heading, description }, index) => (
                  <p className="highlight" key={index}><CheckCircle2 size={15} />{[heading, description].filter(Boolean).join(" · ")}</p>
                ))}
              </div>
              <img src={asset("farm-illustration")} alt="" />
            </>
          ) : tab === "How to Use" ? (
            <div className="full-tab">
              <h2>Application guidance</h2>
              <p>{p.details?.application}</p>
              <p>{p.details?.dosageGuidance}</p>
              {p.details?.dosageTable?.length > 0 && <div className="usage-scroll" tabIndex={0} role="region" aria-label="How to Use table">
                <table><thead><tr>{p.details.dosageTable[0].cells.map((cell,i)=><th scope="col" key={i}>{cell}</th>)}</tr></thead>
                <tbody>{p.details.dosageTable.slice(1).map(({ cells }, row) => <tr key={row}>
                  {cells.map((cell, column) => <td key={column}>{cell}</td>)}
                </tr>)}
              </tbody></table></div>}
              {p.details?.labelUrl && <a href={p.details.labelUrl}>Official product label</a>}
            </div>
          ) : tab === "Specifications" ? (
            <div className="specifications">
              {[
                ["Brand", p.brand], ["Product", p.name], ["Category", p.category],
                ["Technical content", p.record.technicalContent],
                ["Classification", p.record.classification], ["Toxicity", p.record.toxicity],
                ...(p.details?.passport ?? []).map(({ heading, description }) => [heading, description]),
              ].filter(([label, value]) => value && label?.trim().toLowerCase() !== "pack size").map(([label, value], index) => (
                <div key={index}><strong>{label}</strong><span>{value}</span></div>
              ))}
            </div>
          ) : tab === "FAQs" ? (
            <div className="full-tab product-faq-list">
              {p.details?.faqs?.length ? p.details.faqs.map(({ heading, description }, index) => (
                <details key={index} open={selectedFaq === index}>
                  <summary onClick={(event) => {
                    event.preventDefault();
                    setSelectedFaq(current => current === index ? null : index);
                  }}>{heading}</summary>
                  <p>{description}</p>
                </details>
              )) : <p>No FAQs yet.</p>}
            </div>
          ) : <div className="reviews-tab"><p>No reviews yet.</p></div>}
        </div>
      </section>
      <section className="related-section">
        <SectionTitle
          to={categoryLink}
          link="View All"
        >
          Related Products
        </SectionTitle>
        <div className="related-grid">
          {products
            .filter((x) => x.id !== p.id)
            .slice(0, 5)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
      <CropShopSections category="Herbicides" />
    </main>
  );
}

function CartPage() {
  const { byId } = useStore();
  const { cart, setCart, quantity, address, setModal } = useStore();
  const navigate = useNavigate();
  const total = cart.reduce((sum, line) => sum + byId(line.id).price * line.qty, 0);
  return (
    <main className="page-container cart-page">
      <div className="cart-hero">
        <img
          src={asset("cart-hero")}
          alt="Your Shopping Cart. Review your items, delivery details and place your order. Quality agri inputs delivered to your farm."
        />
      </div>
      {cart.length ? (
        <div className="cart-layout">
          <div>
            <section className="cart-items panel">
              <h1>
                <img src={asset("logo-leaf")} alt="" />
                Cart Items ({cart.length})
              </h1>
              <div className="cart-product-list">
                {cart.map((i) => {
                  const p = byId(i.id);
                  return (
                    <article className="cart-product" key={i.id}>
                      <Link
                        className="cart-product-image"
                        to={`/product/${p.id}`}
                      >
                        <img src={p.image || asset("logo-leaf")} alt={p.name} />
                      </Link>
                      <div className="cart-product-info">
                        <Link to={`/product/${p.id}`}>
                          <h2>{p.name}</h2>
                        </Link>
                        <p>
                          {p.description}
                          <br />({p.size})
                        </p>
                        <span className="brand-label">{p.brand}</span>

                      </div>
                      <div className="cart-price">
                        <strong>{money(p.price)}</strong>
                        {p.mrp > p.price && <del>{money(p.mrp)}</del>}
                        {p.discount > 0 && <span>{p.discount}% OFF</span>}
                      </div>
                      <Quantity
                        value={i.qty}
                        onMinus={() => quantity(i.id, -1)}
                        onPlus={() => quantity(i.id, 1)}
                      />
                      <strong className="line-total">
                        {money(p.price * i.qty)}
                      </strong>
                      <button
                        className="remove-button"
                        onClick={() =>
                          setCart((c) => c.filter((x) => x.id !== i.id))
                        }
                      >
                        <Trash2 size={21} />
                        <span>Remove</span>
                      </button>
                    </article>
                  );
                })}
              </div>
              <div className="cart-bottom">
                <p>Shipping is calculated at checkout.</p>

                <Link className="outline-button" to="/products">
                  <ArrowRight className="back-arrow" size={18} />
                  Continue Shopping
                </Link>
              </div>
            </section>
            <img
              className="trust-banner"
              src={asset("trust-banner-clean")}
              alt="Why Farmers Trust CropRx: Genuine & branded products, Pan-India delivery, expert crop support, secure payments, and a farmer friendly platform."
            />
          </div>
          <aside className="cart-sidebar">
            <section className="panel address-panel">
              <h2>
                <MapPin />
                Delivery Address
                <button onClick={() => setModal("address")}>Change</button>
              </h2>
              <div className="address-box">
                <HomeIcon />
                <div>
                  <strong>
                    Home
                    <br />
                    {address.name}
                  </strong>
                  <p>
                    {address.street},<br />
                    {address.pin ? `${address.city} – ${address.pin}` : "Set location"}, Karnataka
                    <br />
                    <b>+91 {address.phone}</b>
                  </p>
                </div>
                <CheckCircle2 className="address-check" fill="#65a91b" />
              </div>
            </section>
            <section className="panel order-summary">
              <h2>
                <Package />
                Order Summary
              </h2>
              <div>
                <span>
                  Item Total ({cart.reduce((s, i) => s + i.qty, 0)} items)
                </span>
                <span>{money(total)}</span>
              </div>
              <p>Shipping and any discounts are calculated at checkout.</p>
              <button
                className="orange-button checkout-button"
                onClick={() => navigate("/login", { state: { from: "/cart" } })}
              >
                <LockKeyhole />
                Proceed to Checkout
                <ArrowRight />
              </button>
              <div className="checkout-trust">
                {[
                  [ShieldCheck, "100% Secure Payments"],
                  [Truck, "Pan-India Delivery"],
                  [Award, "Genuine Products"],
                ].map(([Icon, t]) => (
                  <span key={t}>
                    <Icon />
                    {t}
                  </span>
                ))}
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <div className="empty-state">
          <ShoppingCart size={52} />
          <h1>Your cart is waiting to grow</h1>
          <p>Find the right farm inputs for your next harvest.</p>
          <Link className="orange-button" to="/products">
            Continue Shopping
          </Link>
        </div>
      )}
    </main>
  );
}

function WishlistPage() {
  const { byId } = useStore();
  const { wishlist } = useStore();
  return (
    <main className="page-container secondary-page">
      <Breadcrumb items={["Wishlist"]} />
      <SectionTitle to="/products" link="Continue Shopping">
        Your Wishlist ({wishlist.length})
      </SectionTitle>
      {wishlist.length ? (
        <div className="six-products">
          {wishlist.filter(byId).map((id) => (
            <ProductCard key={id} product={byId(id)} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Heart size={48} />
          <h1>Save your farm favourites</h1>
          <p>Tap the heart on a product to keep it here for later.</p>
          <Link className="orange-button" to="/products">
            Explore Products
          </Link>
        </div>
      )}
    </main>
  );
}
function PestPage() {
  const { products } = useStore();
  const { crops, pests, careReady } = useCatalogue();
  return (
    <main className="page-container pest-page pest-explorer-page">
      <Breadcrumb items={["Pest Control"]} />
      <PestExplorer crops={cropsForSection(crops, "pest-control")} records={pests} ready={careReady}
        getProducts={(crop, issue) => products.filter(({ record }) =>
          matchesPlacement(record, { section: "pest", crop: crop.slug, pest: issue.slug }))}
        renderProduct={(product) => <ProductCard product={product} vertical />}
      />
      <CropShopSections showFarmingAdvice />
    </main>
  );
}

function CropShopSections({ category = "Seeds", showFarmingAdvice = false }) {
  const { products } = useStore();
  return (
    <div className="pest-shop-sections">
      <ProductSection title="Best Selling" />

      <PestShopBanner
        image="croprx-hero"
        to="/products"
        title="Healthier Crops. Higher Yields."
        description="Quality inputs for every stage of your crop."
        action="Shop Farm Inputs"
      />
      <ProductSection title="Trending" />

      <ProductSection
        title={category}
        items={
          products.filter((p) => p.category === category).map((p) => p.id)
        }
      />
      {showFarmingAdvice ? (
        <FarmingAdviceBanner />
      ) : (
        <PestShopBanner
          image="fertilizer-hero-hd"
          to="/category/fertilizers"
          title="Nourish Your Crops"
          description="Balanced nutrition for better growth and higher yields."
          action="Shop Fertilizers"
        />
      )}
      <ProductSection
        title="More Products"
        items={products.map((p) => p.id)}
        to="/products"
      />
    </div>
  );
}

function CropKitPage() {
  const { products } = useStore();
  const catalogue = useCatalogue();
  const { setModal } = useStore();
  return (
    <main className="page-container crop-kit-page">
      <Breadcrumb items={["Crop Kit"]} />
      <CropKitExplorer
        records={catalogue.pests}
        onAskExpert={() => setModal("expert")}
        crops={cropsForSection(catalogue.crops, "crop-kit").map(managedKitCrop)}
        ready={catalogue.careReady || catalogue.ready}
        getProducts={(crop, stage) => products.filter((product) => {
          if (!matchesPlacement(product.record, { section: "kits", crop: crop.slug })) return false;
          const savedStage = product.details?.cropStageId;
          return savedStage ? savedStage === stage.id : matchesStage(product, stage.phase);
        })}
        renderProduct={(product) => <ProductCard product={product} vertical />}
      />
      <CropShopSections category="Fungicides" />
    </main>
  );
}

function PestShopBanner({ image, to, title, description, action }) {
  return (
    <Link className={`pest-shop-banner${image === "croprx-hero" ? " pest-inputs-refresh" : ""}`} to={to} aria-label={action}>
      <img src={asset(image)} alt={title} loading="lazy" />
      <div className="pest-shop-banner-copy">
        <h2>{title}</h2>
        <p>{description}</p>
        <span className="orange-button">
          {action} <ArrowRight size={17} />
        </span>
      </div>
    </Link>
  );
}

function ImageCreditsPage() {
  return (
    <main className="page-container secondary-page image-credits-page">
      <Breadcrumb items={["Image credits"]} />
      <section className="information-panel panel">
        <h1>Image credits</h1>
        <p>
          Pest and crop reference photographs from Wikimedia Commons. Images
          have been resized for display; original authors and licences are
          listed below.
        </p>
        <ul>
          {photoCredits.map((c) => (
            <li key={c.id}>
              <a href={c.page} target="_blank" rel="noreferrer">
                {c.title}
              </a>{" "}
              — {c.creator || "Public-domain image"}.{" "}
              <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                {c.licenseLabel}
              </a>
              .
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function CropsPage() {
  return (
    <main className="page-container secondary-page">
      <Breadcrumb items={["Shop by Crop"]} />
      <Link to="/crop-kit">
        <img
          className="catalog-banner"
          src={asset("crop-kit-banner")}
          alt="Crop Kit: Crop-stage-wise care recommendations, from sowing to harvest"
        />
      </Link>
      <CropSection full />
      <ExpertBanner />
    </main>
  );
}
function BrandsPage() {
  const { brands } = useCatalogue();
  return (
    <main className="page-container secondary-page">
      <Breadcrumb items={["Agricultural Brands"]} />
      <BrandSection />
      <section className="brand-directory">
        {brands.map((b) => (
          <Link key={b.name} to={`/products?brand=${encodeURIComponent(b.name)}`}>
            {b.imageUrl && <ResilientImage src={resolveMediaUrl(b.imageUrl)} alt="" />}
            <h2>{b.name}</h2>
            <span>
              Shop products <ArrowRight size={16} />
            </span>
          </Link>
        ))}
      </section>
      <TrustStrip />
    </main>
  );
}
const infoContent = {
  "about-us": [
    "About CropRx",
    "Better Inputs. Higher Yields.",
    "CropRx brings seeds, fertilizers, crop protection, farm tools and complete crop care solutions together in one place. Our aim is to help farmers find the inputs they need with clear product information and helpful crop support.",
  ],
  "shipping-&-delivery": [
    "Shipping & Delivery",
    "Farm inputs, delivered to your doorstep.",
    "Shipping charges and available delivery options are calculated at checkout.",
  ],
  "help-center--faqs": [
    "Help Center / FAQs",
    "How can we help?",
    "Find product information in the catalog, manage quantities in your cart, or contact an agri expert for crop care guidance.",
  ],
};
function InfoPage() {
  const { page = "page-not-found" } = useParams();
  const { setModal } = useStore();
  if (page === "order-tracking") return <Navigate to="/my-orders" replace />;
  if (page === "image-credits") return <ImageCreditsPage />;
  const title = page
    .split("-")
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
  const content = infoContent[page] || [
    title,
    "Here to help you grow.",
    "For product, delivery, returns or partnership enquiries, our support and agri expert contact options are available below.",
  ];
  return (
    <main className="page-container secondary-page">
      <Breadcrumb items={[content[0]]} />
      <section className="information-panel panel">
        <Sprout size={48} />
        <h1>{content[0]}</h1>
        <h2>{content[1]}</h2>
        <p>{content[2]}</p>
        <button className="orange-button" onClick={() => setModal("expert")}>
          Contact CropRx
        </button>
      </section>
      <TrustStrip />
    </main>
  );
}

function Modal() {
  const { settings } = useCatalogue();
  const digits = settings.supportPhone?.replace(/[^0-9]/g, "") || "";
  const phone = digits.length === 10 ? "91" + digits : digits;
  const { modal, setModal, address, setAddress, setToast } =
    useStore();
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    if (modal) {
      const previousFocus = document.activeElement;
      const handler = (e) => {
        if (e.key === "Escape") setModal(null);
        if (e.key === "Tab") {
          const focusable = [
            ...document.querySelectorAll(
              ".modal button, .modal a, .modal input, .modal select, .modal textarea",
            ),
          ].filter((el) => !el.disabled);
          const first = focusable[0],
            last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      };
      if (!document.querySelector(".modal")?.contains(document.activeElement))
        document.querySelector(".modal button")?.focus();
      document.addEventListener("keydown", handler);
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", handler);
        document.body.style.overflow = prev;
        previousFocus?.focus();
      };
    }
  }, [modal]);
  if (!modal) return null;
  function saveAddress(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    if (!/^\d{6}$/.test(d.pin) || !/^\d{10}$/.test(d.phone)) {
      setError("Enter a valid 6-digit PIN code and 10-digit mobile number.");
      return;
    }
    setAddress(d);
    setModal(null);
    setToast("Delivery address updated");
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setModal(null);
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <button
          className="modal-close icon-button"
          aria-label="Close dialog"
          onClick={() => setModal(null)}
        >
          <X />
        </button>
        {modal === "location" || modal === "address" ? (
          <>
            <MapPin className="modal-icon" />
            <h2 id="modal-title">
              {modal === "location"
                ? "Choose your delivery location"
                : "Delivery Address"}
            </h2>
            <p>Tell us where your farm inputs should arrive.</p>
            <form className="modal-form" onSubmit={saveAddress}>
              <label>
                Full name
                <input
                  name="name"
                  required
                  defaultValue={address.name}
                  autoFocus
                />
              </label>
              <label>
                Mobile number
                <input
                  name="phone"
                  inputMode="tel"
                  required
                  maxLength={10}
                  defaultValue={address.phone}
                />
              </label>
              <label>
                Address
                <input name="street" required defaultValue={address.street} />
              </label>
              <div className="form-row">
                <label>
                  City
                  <input name="city" required defaultValue={address.city} />
                </label>
                <label>
                  PIN code
                  <input
                    name="pin"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    defaultValue={address.pin}
                  />
                </label>
              </div>
              {error && <p className="field-error">{error}</p>}
              <button className="orange-button" type="submit">
                Save Delivery Address
              </button>
            </form>
          </>
        ) : modal === "expert" ? (
          <>
            <Headphones className="modal-icon" />
            <h2 id="modal-title">Talk to Our Agri Expert</h2>
            <p>
              Get help with crop nutrition, product selection and seasonal crop
              care.
            </p>
            {phone && <>
            <a className="contact-option" href={`tel:+${phone}`}>
              <Phone />
              <span>
                <strong>Call our agri expert</strong>
                <small>{settings.supportPhone}</small>
              </span>
              <ArrowRight />
            </a>
            <a
              className="contact-option"
              href={`https://wa.me/${phone}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle />
              <span>
                <strong>Chat on WhatsApp</strong>
                <small>Tell us about your crop</small>
              </span>
              <ArrowRight />
            </a>
            </>}
            {settings.contactEmail && <a className="contact-option" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
            {!phone && !settings.contactEmail && <Link to="/support" onClick={() => setModal(null)}>Contact support</Link>}
            <div className="expert-topics">
              <span>
                <Check />
                Crop & nutrient planning
              </span>
              <span>
                <Check />
                Pest & disease management
              </span>
              <span>
                <Check />
                Product recommendations
              </span>
              <span>
                <Check />
                Seasonal crop guidance
              </span>
            </div>
          </>
        ) : modal === "weather" ? (
          <>
            <Sun className="modal-icon weather-sun" />
            <h2 id="modal-title">{address.city} Weather</h2>
            <p>Live weather is currently unavailable.</p>
          </>
        ) : modal === "app" ? (
          <>
            <Sprout className="modal-icon" />
            <h2 id="modal-title">CropRx, wherever you farm</h2>
            <p>
              Shop farm inputs and explore crop care from your phone. The mobile
              app is coming soon; you can use this responsive website in the
              meantime.
            </p>
            <button className="orange-button" onClick={() => setModal(null)}>
              Continue Shopping
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Query changes update selections within a page, so keep its scroll position.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
export { HomePage, CatalogPage, ProductPage, CartPage, WishlistPage, PestPage, CropKitPage, CropsPage, BrandsPage, InfoPage };
function StoreProviderForAccount({ children }) {
  const { user } = useAuth();
  return <StoreProvider key={user?.uid ?? "guest"}>{children}</StoreProvider>;
}
export default function ZipStorefrontLayout() {
  return (
    <div className="zip-storefront">
      <StoreProviderForAccount>
        <ScrollToTop />
        <Header />
        <Outlet />
        <Footer />
      </StoreProviderForAccount>
    </div>
  );
}
