import { ResilientImage } from "./ResilientImage";
import { api } from "../commerce/services/api";
import { useAuth } from "../commerce/auth/AuthContext";
import type { Cart } from "../commerce/services/commerce";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Truck,
  ChevronDown,
  Heart,
  ShoppingCart,
  UserRound,
  Search,
  Menu,
  Sprout,
  Tag,
  Languages,
  X,
} from "lucide-react";
import { asset, categories } from "../data/catalogue";
import { useStore } from "../context/Store";
import { useLanguage } from "../context/Language";
import { DeliveryWeather } from "./DeliveryWeather";

export default function Header() {
  const { language, setLanguage, t } = useLanguage();
  const store = useStore(),
    navigate = useNavigate(),
    location = useLocation();
  const [search, setSearch] = useState(""),
    [menu, setMenu] = useState(false),
    [mobile, setMobile] = useState(false);
  const { user } = useAuth();
  const [remoteCart, setRemoteCart] = useState<{
    uid: string;
    count: number;
  } | null>(null);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    let version = 0;
    const load = async () => {
      const request = ++version;
      try {
        const { data } = await api.get<Cart>("/cart", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted && version === request)
          setRemoteCart({
            uid: user.uid,
            count: data.items.reduce((total, item) => total + item.quantity, 0),
          });
      } catch {
        // Keep the last confirmed count when the server is temporarily unavailable.
      }
    };
    const update = () => void load();
    update();
    window.addEventListener("agristore:cart-updated", update);
    return () => {
      controller.abort();
      window.removeEventListener("agristore:cart-updated", update);
    };
  }, [user]);
  const cartCount =
    store.cart.reduce((total, item) => total + item.quantity, 0) +
    (remoteCart && remoteCart.uid === user?.uid ? remoteCart.count : 0);
  const companion = location.pathname === "/home-companion";
  const headerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const updateScrollPadding = () => {
      root.style.setProperty(
        "--site-header-height",
        `${header.offsetHeight}px`,
      );
    };

    updateScrollPadding();
    const observer = new ResizeObserver(updateScrollPadding);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-header-height");
    };
  }, []);

  function closeMenus() {
    setMenu(false);
    setMobile(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    navigate("/shop?q=" + encodeURIComponent(search));
    closeMenus();
  }
  return (
    <div className="sticky-site-header" ref={headerRef}>
      <div className="announcement">
        <span>
          <Truck size={18} /> {t("Pan-India Delivery")} <i />{" "}
          {t("Genuine & Verified Products")} <i /> {t("Expert Agri Support")}
        </span>
        <Link to="/support">
          <Sprout size={16} /> {t("Need Crop Advice?")}{" "}
          <b>{t("Talk to Our Agri Expert")}</b>{" "}
          <span className="phone">8951841657</span>
        </Link>
      </div>
      <header
        className={"site-header " + (companion ? "companion-header" : "")}
      >
        <div className="header-main">
          <Link to="/" className="brand">
            <ResilientImage
              src="/storefront-assets/croprx-logo.webp"
              alt="CropRx"
              width={300}
              height={84}
            />
          </Link>
          <nav className={mobile ? "mobile-open" : ""}>
            <NavLink to="/">
              <span>{t("Home")}</span>
            </NavLink>
            <div className="nav-menu">
              <button
                type="button"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                {t("Categories")} <ChevronDown size={14} />
              </button>
              {menu && (
                <div className="category-dropdown">
                  {categories
                    .filter((c) => c !== "Irrigation" && c !== "Farm Tools")
                    .map((c) => (
                      <Link
                        key={c}
                        to={"/shop?category=" + encodeURIComponent(c)}
                        onClick={closeMenus}
                      >
                        <Sprout size={16} />
                        {t(c)}
                      </Link>
                    ))}
                  <Link to="/my-farm" onClick={closeMenus}>
                    {t("My Farm Dashboard")}
                  </Link>
                  <Link to="/support" onClick={closeMenus}>
                    {t("Help & Support")}
                  </Link>
                </div>
              )}
            </div>
            <NavLink to="/crop-solutions">{t("Crop Kit")}</NavLink>
            <NavLink to="/brands">{t("Brands")}</NavLink>
            <NavLink className="offers-link" to="/offers">
              <Tag size={16} /> {t("Offers")}
            </NavLink>
          </nav>
          <label className="language-selector">
            <Languages size={18} aria-hidden="true" />
            <select
              aria-label="Language / भाषा"
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
            <ChevronDown size={12} aria-hidden="true" />
          </label>
          <DeliveryWeather />
          <div className="header-actions">
            <Link to="/wishlist">
              <Heart />
              <small>{t("Wishlist")}</small>
              {store.wishlist.length > 0 && <sup>{store.wishlist.length}</sup>}
            </Link>
            <Link to="/cart">
              <ShoppingCart />
              <sup>{cartCount}</sup>
              <small>{t("Cart")}</small>
            </Link>
            <Link to="/account">
              <UserRound />
              <small>{t("Sign In")}</small>
            </Link>
          </div>
          <button
            className="mobile-toggle"
            aria-label="Toggle navigation"
            onClick={() => {
              setMenu(false);
              setMobile(!mobile);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
        <div className="search-row">
          <form className="search" onSubmit={submit}>
            <Search />
            <input
              aria-label="Search products"
              placeholder={t(
                "Search for seeds, fertilizers, pesticides, crop kits, brands, solutions...",
              )}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="search-button">{t("Search")}</button>
          </form>
        </div>
        {!["/support", "/my-farm"].includes(location.pathname) && (
          <div className="category-strip">
            {[
              "Seeds",
              "Insecticides",
              "Fungicides",
              "Herbicides",
              "Growth Promoters",
              "Nutrients",
              "NPK & Micronutrients",
              "Crop Kits",
            ].map((c, i) => (
              <Link
                to={
                  c === "Crop Kits"
                    ? "/crop-solutions"
                    : "/shop?category=" +
                      encodeURIComponent(
                        [
                          "Seeds",
                          "Insecticides",
                          "Fungicides",
                          "Herbicides",
                          "Growth Promoters",
                          "Nutrients",
                          "N.P.K",
                        ][i],
                      )
                }
                key={c}
              >
                <span className="category-icon">
                  <ResilientImage
                    src={asset(
                      i === 0
                        ? "crop-groundnut"
                        : i === 1
                          ? "symptom-pest"
                          : i === 2
                            ? "symptom-leaf-spots"
                            : i === 3
                              ? "growth-2"
                              : i === 4
                                ? "stage-2"
                                : i === 5
                                  ? "stage-3"
                                  : i === 6
                                    ? "product-npk"
                                    : "feature-kits",
                    )}
                    alt=""
                  />
                </span>
                <b>{t(c)}</b>
              </Link>
            ))}
          </div>
        )}
      </header>
    </div>
  );
}
