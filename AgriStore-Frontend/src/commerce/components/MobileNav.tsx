import { NavLink } from "react-router-dom";
import { Home, Grid2X2, ShoppingCart, UserRound, Phone } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../customer/CartContext";
import WhatsAppIcon from "./WhatsAppIcon";
import {
  supportPhoneHref,
  supportPhoneLabel,
  whatsAppHref,
} from "../services/support";
export default function MobileNav() {
  const { user } = useAuth();
  const { cart } = useCart();
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const tabs = [
    { to: "/", label: "Home", icon: Home },
    { to: "/shop", label: "Categories", icon: Grid2X2 },
    {
      to: "/cart",
      label: count ? `Cart (${count})` : "Cart",
      icon: ShoppingCart,
    },
    { to: user ? "/account" : "/login", label: "Account", icon: UserRound },
  ];
  return (
    <nav className="mobile-nav store-mobile-nav" aria-label="Mobile navigation">
      {tabs.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === "/"}>
          <Icon size={21} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
      <a
        className="mobile-support-link"
        href={whatsAppHref()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support"
      >
        <WhatsAppIcon size={20} />
        <span>WhatsApp</span>
      </a>
      <a
        className="mobile-support-link"
        href={supportPhoneHref}
        aria-label={`Call CropRx support at ${supportPhoneLabel}`}
      >
        <Phone size={20} aria-hidden="true" />
        <span>Call</span>
      </a>
    </nav>
  );
}
