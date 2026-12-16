import { ResilientImage } from "./ResilientImage";
import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import { asset } from "../data/catalogue";
import { useLanguage } from "../context/Language";
const socialLinks = [
  { name: "YouTube", url: "https://www.youtube.com/", icon: "youtube" },
  {
    name: "Instagram",
    url: "https://www.instagram.com/",
    icon: "instagram-gradient",
  },
  { name: "Facebook", url: "https://www.facebook.com/", icon: "facebook" },
];

export function FooterSocialLinks({ includeYouTube = true } = {}) {
  return (
    <div className="socials">
      {socialLinks.filter(({ name }) => includeYouTube || name !== "YouTube").map(({ name, url, icon }) => (
        <a
          key={name}
          href={url}
          aria-label={name}
          target="_blank"
          rel="noreferrer"
        >
          <ResilientImage
            src={`/assets/social-${icon}.svg`}
            alt=""
            width="19"
            height="19"
          />
        </a>
      ))}
    </div>
  );
}

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <img src="/storefront-assets/croprx-logo.webp" alt="CropRx" width="168" height="47" style={{background:"white", borderRadius:6, padding:4}} />
          </Link>
          <p>
            {t(
              "Your one-stop online store for seeds, fertilizers, pesticides, crop nutrition and farm tools.",
            )}
          </p>
          <FooterSocialLinks />
        </div>
        {[
          [
            "Shop",
            [
              "All Products",
              "Seeds",
              "Crop Protection",
              "Crop Nutrition",
              "Farm Tools",
            ],
          ],
          [
            "Crop Solutions",
            ["By Crop", "By Season", "Crop Care Guide", "Expert Advice"],
          ],
          [
            "Support",
            [
              "FAQs",
              "Shipping & Delivery",
              "Returns & Refunds",
              "Track Order",
              "Contact Us",
            ],
          ],
          [
            "About CropRx",
            [
              "About Us",
              "Our Promise",
              "Partner With Us",
              "Blogs & Farming Tips",
            ],
          ],
        ].map(([title, links]) => (
          <div className="footer-column" key={title as string}>
            <b>{t(title as string)}</b>
            {(links as string[]).map((label, i) => (
              <Link
                key={t(label)}
                to={
                  title === "Shop"
                    ? "/shop" +
                      (i ? "?category=" + encodeURIComponent(label) : "")
                    : title === "Crop Solutions"
                      ? "/crop-solutions"
                      : title === "Support"
                        ? "/support" +
                          (label === "Track Order" ? "?topic=Track Order" : "")
                        : label === "Blogs & Farming Tips"
                          ? "/learning"
                          : "/about"
                }
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
        <div className="footer-app">
          <b>{t("Get the CropRx App")}</b>
          <p>{t("Shop, get crop alerts and expert tips on the go.")}</p>
          <div>
            <Link to="/app">
              <ResilientImage
                src={asset("google-play")}
                alt="Google Play app information"
              />
            </Link>
            <Link to="/app">
              <ResilientImage src={asset("app-store")} alt="App Store app information" />
            </Link>
          </div>
          <Link className="footer-contact" to="/support">
            <Phone size={14} /> +91 8951841657
          </Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 CropRx. All Rights Reserved.</span>
        <Link to="/policies">{t("Privacy Policy")}</Link>
        <Link to="/policies">{t("Terms & Conditions")}</Link>
        <Link to="/policies">{t("Refund Policy")}</Link>
        <Link to="/home-classic">{t("Classic Home")}</Link>
        <Link to="/home-companion">{t("Companion Home")}</Link>
      </div>
    </footer>
  );
}
