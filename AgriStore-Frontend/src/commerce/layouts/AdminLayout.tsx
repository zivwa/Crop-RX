import {
  Outlet,
  NavLink,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Fragment, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Tags,
  BadgePercent,
  Images,
  Users,
  ChartColumn,
  Settings,
  LogOut,
  ChevronDown,
  Sprout,
  Bug,
} from "lucide-react";
const routes = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Manage Products", icon: Package },
  { to: "/admin/crops", label: "Manage Crops", icon: Sprout },
  { to: "/admin/pests", label: "Pests & Diseases", icon: Bug },
  { to: "/admin/inventory", label: "Inventory", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/brands", label: "Brands", icon: Tags },
  { to: "/admin/offers", label: "Offers", icon: BadgePercent },
  { to: "/admin/deal-slides", label: "Deals of the Day", icon: Images },
  { to: "/admin/home-banners", label: "Homepage Banners", icon: Images },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/shipping", label: "Shipping", icon: ShoppingBag },
  { to: "/admin/contacts", label: "Contact inbox", icon: ShoppingBag },
  { to: "/admin/reports", label: "Reports & analytics", icon: ChartColumn },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];
export default function AdminLayout() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const isProductPage = location.pathname.startsWith("/admin/products");
  const [productsOpen, setProductsOpen] = useState(() => isProductPage);
  useEffect(() => {
    if (isProductPage) setProductsOpen(true);
  }, [isProductPage]);
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo">
          <img src="/storefront-assets/croprx-logo.webp" alt="CropRx" width="156" height="44" style={{background:"white", borderRadius:6, padding:4, maxWidth:"100%", height:"auto"}} />
          <small>Administration</small>
        </Link>
        <nav aria-label="Admin navigation">
          {routes.map(({ to, label, icon: Icon, end }) => (
            <Fragment key={to}>
              {to === "/admin/products" ? (
                <button
                  type="button"
                  className={`admin-products-toggle${location.pathname.startsWith("/admin/products") ? " active" : ""}`}
                  aria-expanded={productsOpen}
                  onClick={() => setProductsOpen((open) => !open)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  <ChevronDown
                    className={productsOpen ? "is-open" : ""}
                    size={16}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <NavLink to={to} end={end}>
                  <Icon size={18} />
                  {label}
                </NavLink>
              )}
              {to === "/admin/products" && productsOpen && (
                <div className="admin-subnav" aria-label="Product sections">
                  {[
                    ["categories", "Categories"],
                    ["pest", "Pest Control"],
                    ["kits", "Complete Crop Kit"],
                    ["store", "Store"],
                    ["npk-store", "N.P.K Store"],
                    ["store-seeds", "Store Seeds"],
                    ["organic", "Organic and Natural Farming"],
                    ["nutrients", "Crop Nutrition"],
                  ].map(([id, name]) => (
                    <NavLink key={id} to={`/admin/products/sections/${id}`}>
                      {name}
                    </NavLink>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </nav>
        <Link className="back-link" to="/">
          ← Customer website
        </Link>
        <button
          className="admin-logout"
          onClick={async () => {
            try {
              await logout();
              navigate("/admin/login", { replace: true });
            } catch {
              setError("Unable to log out. Try again.");
            }
          }}
        >
          <LogOut size={17} /> Log out
        </button>
        {error && <p role="alert">{error}</p>}
      </aside>
      <div className="admin-content">
        <div className="admin-top">
          <strong>CropRx Management</strong>
          <span>{user?.email}</span>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
