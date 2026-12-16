import { Link } from "react-router-dom";
import Brand from "./Brand";
import { FooterSocialLinks } from "../../components/Footer";
import { useLanguage } from "../i18n/LanguageContext";
export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Brand />
          <p>{t("CropRx brings crop care and farm essentials into one shopping experience.")}</p>
          <FooterSocialLinks includeYouTube={false} />
          <small>{t("Development store · no real payments or deliveries.")}</small>
        </div>
        <div>
          <h4>{t("Explore")}</h4>
          <Link to="/shop">{t("All products")}</Link>
          <Link to="/shop">{t("Categories")}</Link>
          <Link to="/crop-solutions">{t("Shop by crop")}</Link>
        </div>
        <div>
          <h4>{t("Account")}</h4>
          <Link to="/login">{t("Login")}</Link>
          <Link to="/cart">{t("Cart")}</Link>
          <Link to="/my-orders">{t("My orders")}</Link>
        </div>
        <div>
          <h4>{t("Information")}</h4>
          <Link to="/about">{t("About us")}</Link>
          <Link to="/policies">{t("Shipping policy")}</Link>
          <Link to="/policies">{t("Return policy")}</Link>
          <Link to="/support">{t("Contact")}</Link>
          <a href="/image-credits.html">{t("Image credits")}</a>
        </div>
      </div>
      <div className="container footer-bottom">
        &copy; {new Date().getFullYear()} CropRx - Development by ZIVWA Global
        Solutions
      </div>
    </footer>
  );
}
