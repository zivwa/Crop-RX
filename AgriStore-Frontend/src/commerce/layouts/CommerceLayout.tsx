import { Outlet, useLocation } from "react-router-dom";
import MobileNav from "../components/MobileNav";
import Header from "../components/Header";
import Footer from "../components/Footer";
import WhatsAppIcon from "../components/WhatsAppIcon";
import { StorefrontProvider } from "../components/StorefrontUI";
import { CartProvider } from "../customer/CartContext";
import { LanguageProvider } from "../i18n/LanguageContext";
import { whatsAppHref } from "../services/support";

export default function CommerceLayout() {
  const { pathname } = useLocation();
  const isSignIn = /^\/(?:admin\/)?login\/?$/i.test(pathname);
  return (
    <LanguageProvider>
      <CartProvider>
        <StorefrontProvider>
          <Header />
          <main id="main-content">
            <Outlet />
          </main>
          <Footer />
          {!isSignIn && <MobileNav />}
          <a
            className="floating-whatsapp"
            href={whatsAppHref(
              "Hello CropRx, I have a question about your products. " +
                window.location.href,
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
          >
            <WhatsAppIcon size={25} />
          </a>
        </StorefrontProvider>
      </CartProvider>
    </LanguageProvider>
  );
}
