import { resolveMediaUrl } from "../commerce/services/api";
import { cropClips, dealSlideSources, featureData, type DealSlides } from "../commerce/services/dealSlides";
import { useResource } from "../commerce/pages/CommercePages";
import { ResilientImage } from "../components/ResilientImage";
import { useCatalogue } from "../context/Catalogue";
import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sprout,
} from "lucide-react";
import {
  asset,
  products as originalProducts,
  categories,
  crops,
  stages,
  stageArtwork,
} from "../data/catalogue";
import { useLanguage } from "../context/Language";
import { brandLogos, seedBrands } from "../data/brands";
import { farmingInputs } from "../data/farming-inputs";
import { Heading, Hero, ProductCard, TrustStrip } from "../components/ui";
import { matchesCategory } from "../lib/catalogue";

function PestControlBanner() {
  const { language } = useLanguage();
  const hi = language === "hi";
  const tile = (crop: string, image: string, label: string) => (
    <Link
      className={"home-pest-tile home-pest-" + crop.toLowerCase()}
      to={"/pest-control?crop=" + crop.toLowerCase()}
    >
      <ResilientImage src={asset(image)} alt="" loading="lazy" />
      <strong>{label}</strong>
      <span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </span>
    </Link>
  );
  return (
    <section className="home-pest-banner" aria-labelledby="home-pest-title">
      <div className="home-pest-main">
        <div className="home-pest-copy">
          <h2 id="home-pest-title">
            {hi ? "कीट और रोग नियंत्रण" : "Pest Control"}
            <span>{hi ? "आपकी फसलों के लिए" : "for your crops"}</span>
          </h2>
          <p>
            {hi
              ? "खेत में कीट और रोग के लक्षणों की तुलना करने के लिए फसल चुनें।"
              : "Choose a crop to compare signs of pests and disease in the field."}
          </p>
          <Link className="home-pest-cta" to="/pest-control">
            {hi ? "कीट और रोग नियंत्रण देखें" : "Open Pest Control"}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {tile("Cotton", "home-pest-cotton", hi ? "कपास के कीट" : "Cotton pests")}
      </div>
      <div className="home-pest-side">
        {tile("Chilli", "home-pest-chilli", hi ? "मिर्च के कीट" : "Chilli pests")}
        {tile("Rice", "home-pest-rice", hi ? "धान के कीट" : "Paddy pests")}
      </div>
    </section>
  );
}

export function OrganicFarmingSection() {
  const { t } = useLanguage();
  return (
    <section
      className="organic-farming"
      aria-labelledby="organic-farming-title"
    >
      <h2 id="organic-farming-title">{t("Organic and Natural Farming Kit")}</h2>
      <p>{t("A thoughtful approach to soil and crop care.")}</p>
      <div className="organic-farming-grid">
        {farmingInputs.map(({ id, label, description }) => (
          <Link
            className="organic-farming-card"
            to={`/shop?farmingInput=${id}#shop-results`}
            key={id}
            aria-labelledby={`farming-card-${id}`}
          >
            <div className="organic-farming-art">
              <ResilientImage
                src={asset("farming-" + id)}
                alt=""
                loading="lazy"
                width="744"
                height="496"
              />
            </div>
            <div className="organic-farming-copy">
              <h3 id={`farming-card-${id}`}>{t(label)}</h3>
              <p>{t(description)}</p>
              <span>
                {t("Explore")} <ArrowRight size={16} aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function CategoryBrands({
  category,
}: {
  category: "Seeds" | "Crop Protection";
}) {
  const { t } = useLanguage();
  const seeds = category === "Seeds";
  const title = t(seeds ? "Seeds Brands" : "Pesticides Brands");
  const categoryQuery = "category=" + encodeURIComponent(category);
  return (
    <section
      className="seed-brands"
      id={seeds ? "seed-brands" : "pesticides-brands"}
      aria-label={title}
    >
      <Heading to={"/brands?" + categoryQuery} label={t("View All")}>
        {title}
      </Heading>
      <div className="seed-brand-grid">
        {(seeds ? seedBrands : brandLogos).map(({ id, name, src }) => (
          <Link
            key={id}
            to={`/shop?${categoryQuery}&brand=${id}#shop-results`}
            aria-label={name}
            className={
              id === "bayer" || id === "godrej" ? "seed-brand-dark" : undefined
            }
          >
            <ResilientImage src={src} alt="" loading="lazy" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function CategoryProductRows() {
  const { products } = useCatalogue();
  const { t } = useLanguage();
  const rows = categories
    .filter(
      (category) =>
        !["Irrigation", "Farm Tools", "Pest Management"].includes(category),
    )
    .flatMap((category) =>
      category === "Fertilizers" ? ["Pest Management", category] : [category],
    )
    .map((category) => ({
      title: category,
      label: t(category === "Pest Management" ? "Pesticides" : category),
      to: "/shop?category=" + encodeURIComponent(category),
      items: products.filter(
        (product) => !product.demo && matchesCategory(product, category),
      ),
    }));

  return (
    <div className="home-category-product-rows">
      {rows.map(({ title, label, to, items }) => (
        <Fragment key={to}>
          {title === "Pest Management" && <OrganicFarmingSection />}
          <section className="home-category-product-row" aria-label={label}>
            <Heading to={to} label={t("View All")}>
              {label}
            </Heading>
            {items.length > 0 ? (
              <div className="home-category-products">
                {items.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <p className="home-category-empty">
                {t("No kits are listed in this category yet.")}
              </p>
            )}
          </section>
          {title === "Seeds" && <CategoryBrands category="Seeds" />}
          {title === "Crop Nutrition" && (
            <div className="home-benefits-banner">
              <ResilientImage
                src={asset("home-benefits-banner")}
                alt="100% genuine and branded products, Pan-India delivery, secure payments, and expert agri support."
                lang="en"
                width={2138}
                height={314}
                loading="lazy"
              />
              <TrustStrip featured showReturns={false} />
            </div>
          )}
          {title === "Pest Management" && (
            <CategoryBrands category="Crop Protection" />
          )}
        </Fragment>
      ))}
    </div>
  );
}

function PromotionCard({
  feature,
  carousel = false,
  imageOverride,
}: {
  feature: (typeof featureData)[number];
  carousel?: boolean;
  imageOverride?: string;
}) {
  const { t } = useLanguage();
  const [theme, title, text, cta, to, eyebrow, image] = feature;
  return (
    <Link to={to} className={"promotion promotion-" + theme}>
      <ResilientImage src={imageOverride || asset(carousel ? "carousel-promo-" + theme : image)} alt="" />
      <div className="promotion-copy">
        <span className="promotion-symbol">
          <Sprout size={16} aria-hidden="true" />
        </span>
        <small>{t(eyebrow)}</small>
        <h2>{t(title)}</h2>
        <p>{t(text)}</p>
        <span className="promotion-cta">{t(cta)}</span>
      </div>
    </Link>
  );
}

export function PromotionCarousel({ showClips = false }: { showClips?: boolean }) {
  const { t } = useLanguage();
  const [slide, setSlide] = useState({ index: 0, direction: "" });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(3);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [paused, setPaused] = useState(false);
  const slides = useResource<DealSlides>(showClips ? "/deal-slides" : "/home-banners");
  const count = showClips ? cropClips.length : featureData.length;
  const labels = showClips
    ? cropClips.map(([, label]) => label)
    : featureData.map(([, title]) => title);
  const rotating = !reducedMotion && !hovered && !focused && !paused;
  const slideIndex = (index: number) => (index + count) % count;

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 580px)");
    const tablet = window.matchMedia("(max-width: 900px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncLayout = () => {
      setVisibleCount(mobile.matches ? 1 : tablet.matches ? 2 : 3);
      setReducedMotion(motion.matches);
    };
    const queries = [mobile, tablet, motion];
    syncLayout();
    queries.forEach((query) => query.addEventListener("change", syncLayout));
    return () =>
      queries.forEach((query) =>
        query.removeEventListener("change", syncLayout),
      );
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(
      () => {
        if (!document.hidden)
          setSlide(({ index }) => ({
            index: (index + 1) % count,
            direction: "forward",
          }));
      },
      showClips ? 10000 : 6000,
    );
    return () => window.clearInterval(timer);
  }, [rotating, slide.index, count, showClips]);

  function move(step: number) {
    setSlide(({ index }) => ({
      index: slideIndex(index + step),
      direction: step < 0 ? "backward" : "forward",
    }));
  }

  return (
    <section
      className={
        showClips
          ? "promotion-carousel crop-clip-carousel"
          : "promotion-carousel"
      }
      aria-label={t(showClips ? "Crop clips" : "Featured promotions")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <div
        className="promotion-viewport"
        aria-live={rotating ? "off" : "polite"}
      >
        <div className={`promotion-track ${slide.direction}`} key={slide.index}>
          {[-1, 0, 1, 2, 3, 4].map((offset) => {
            const index = slideIndex(slide.index + offset);
            const sources = showClips ? dealSlideSources(slides.data, index) : null;
            return (
              <div key={offset} inert={offset < 0 || offset >= visibleCount}>
                {sources ? (
                  <picture className="crop-clip-card">
                    <source media="(prefers-reduced-motion: reduce)" srcSet={sources.poster} />
                    <ResilientImage
                      src={paused ? sources.poster : sources.image}
                      alt={slides.data?.[index + 1] ? `Deal ${index + 1}` : t(cropClips[index][1])}
                      width={480}
                      height={271}
                    />
                  </picture>
                ) : (
                  <PromotionCard
                    feature={featureData[index]}
                    carousel
                    imageOverride={resolveMediaUrl(slides.data?.[index + 1]?.imageUrl)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="promotion-controls">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label={t(
            showClips ? "Previous crop clip" : "Previous promotion",
          )}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        {labels.map((title, index) => (
          <button
            className="promotion-dot"
            type="button"
            key={title}
            aria-label={t(title)}
            aria-current={slide.index === index ? "true" : undefined}
            onClick={() => setSlide({ index, direction: "" })}
          >
            <span />
          </button>
        ))}
        <button
          type="button"
          onClick={() => move(1)}
          aria-label={t(showClips ? "Next crop clip" : "Next promotion")}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      {showClips && !reducedMotion && (
        <button
          className="crop-clip-playback"
          type="button"
          aria-label={t(paused ? "Play crop clips" : "Pause crop clips")}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play size={17} aria-hidden="true" />
          ) : (
            <Pause size={17} aria-hidden="true" />
          )}
        </button>
      )}
    </section>
  );
}

function CropKitBanner() {
  const { t } = useLanguage();
  return (
    <Link className="home-crop-care" to="/crop-solutions">
      <div className="home-crop-care-copy">
        <h2>{t("Crop Kit")}</h2>
        <p>{t("Weekly crop-wise care recommendations")}</p>
      </div>
      <ResilientImage
        src={asset("home-crop-care-growth")}
        alt=""
        loading="lazy"
        width="1600"
        height="308"
      />
    </Link>
  );
}

export default function Home({
  variant = "main",
}: {
  variant?: "main" | "classic" | "companion";
}) {
  const { t } = useLanguage();
  const [slide, setSlide] = useState(0),
    [dealOffset, setDealOffset] = useState(0);
  const { products } = useCatalogue();
  const deals = [
    originalProducts[0].id,
    originalProducts[10].id,
    originalProducts[1].id,
    originalProducts[11].id,
    originalProducts[7].id,
    originalProducts[4].id,
  ].flatMap((id) => products.filter((product) => product.id === id));
  const chosen = Array.from(
    { length: deals.length },
    (_, i) => deals[(i + dealOffset) % deals.length],
  );
  const companion = variant === "companion",
    classic = variant === "classic";
  const storeHome = variant === "main";
  function changeSlide(step: number) {
    setSlide((current) => (current + step + 2) % 2);
  }

  return (
    <>
      {!storeHome && (
        <div className={classic ? "home-hero-wrap inset" : "home-hero-wrap"}>
          <Hero
            image={
              slide === 1
                ? classic
                  ? "home-hero"
                  : "classic-hero"
                : classic
                  ? "classic-hero"
                  : "companion-hero"
            }
            label="Shop farm inputs and crop solutions"
            to="/shop"
            secondary={companion ? "/my-farm" : undefined}
          />
          <button
            className="slider-arrow prev"
            aria-label="Previous banner"
            onClick={() => changeSlide(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="slider-arrow next"
            aria-label="Next banner"
            onClick={() => changeSlide(1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <main className={"home-page " + (classic ? "classic-home" : "")}>
        {storeHome && <PromotionCarousel />}
        {companion && (
          <div className="promotion-grid">
            {featureData.map((feature) => (
              <PromotionCard key={feature[1]} feature={feature} />
            ))}
          </div>
        )}
        {(classic || companion) && (
          <>
            <Heading to="/offers" label="View All Deals">
              {classic ? "Seasonal Deals & Offers" : "Ongoing Offers & Deals"}
            </Heading>
            <div className="offer-grid">
              {[0, 1, 2, 3].map((i) => (
                <Link key={i} to={i === 1 ? "/shop?category=Seeds" : "/offers"}>
                  <ResilientImage
                    src={asset("offer-" + i)}
                    alt={
                      [
                        "Deals of the Day — Shop Now",
                        "Seeds — Shop Now",
                        "Seasonal Demand Products — Shop Now",
                        "Most Bought Products — Shop Now",
                      ][i]
                    }
                  />
                </Link>
              ))}
            </div>
          </>
        )}
        <div className={classic || companion ? "" : "home-stack"}>
          <section>
            <Heading to="/offers" label={t("View All Deals")}>
              {companion ? (
                "Featured Products"
              ) : classic ? (
                "Seasonal Deals & Offers"
              ) : (
                <>
                  {t("Deals of the Day")} <span className="lightning">ϟ</span>
                  <span className="countdown">{t("Limited-time deals")}</span>
                </>
              )}
            </Heading>
            <div className="carousel-products">
              <button
                className="carousel-prev"
                aria-label="Previous deals"
                onClick={() =>
                  setDealOffset((dealOffset + deals.length - 1) % deals.length)
                }
              >
                <ChevronLeft size={20} />
              </button>
              <div className={"product-grid " + "six-cols"}>
                {(classic || companion
                  ? Array.from(
                      { length: deals.length },
                      (_, i) => deals[(i + dealOffset) % deals.length],
                    )
                  : chosen
                ).map((p) => (
                  <ProductCard key={p.id} product={p} compact />
                ))}
              </div>
              <button
                className="carousel-next"
                aria-label="Next deals"
                onClick={() => setDealOffset((dealOffset + 1) % deals.length)}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </section>
          {storeHome && (
            <div>
              <PestControlBanner />
            </div>
          )}
          {!classic && !companion && (
            <section>
              <CropKitBanner />
              <Heading
                id="shop-by-crop"
                to="/crop-solutions"
                label={t("View All Crops")}
              >
                {t("Shop by Crop")}
              </Heading>
              <div className="crop-grid seven">
                {crops.map((c) => (
                  <Link to={"/crop-solutions?crop=" + c.name} key={c.name}>
                    <ResilientImage
                      src={asset("shop-crop-" + c.image)}
                      alt=""
                      loading="lazy"
                    />
                    <b>{t(c.name)}</b>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
        {companion && (
          <div className="discover-crops">
            <div>
              <Sprout size={38} />
              <h2>Discover Crop Solutions</h2>
              <p>Find the right products for your crop and its growth stage.</p>
            </div>
            <div className="discover-options">
              <b>1. Select Crop</b>
              {crops.slice(0, 6).map((c) => (
                <Link to={"/crop-solutions?crop=" + c.name} key={c.name}>
                  <ResilientImage src={asset("crop-" + c.image)} alt="" />
                  {c.name}
                </Link>
              ))}
            </div>
            <div className="discover-options">
              <b>2. Select Growth Stage</b>
              {stages.map((s) => (
                <Link to={"/crop-solutions?stage=" + s} key={s}>
                  <ResilientImage src={asset(stageArtwork[s])} alt="" />
                  {s}
                </Link>
              ))}
            </div>
          </div>
        )}
        {!classic && (
          <div className="brands-trust">
            {storeHome && <CategoryProductRows />}
            <section>
              <Heading to="/brands" label={t("View All Brands")}>
                {t("Top Agricultural Brands")}
              </Heading>
              <div className="brand-strip">
                {brandLogos.map((b) => (
                  <Link
                    to={"/shop?brand=" + b.id}
                    key={b.id}
                    aria-label={b.name}
                  >
                    <ResilientImage src={b.src} alt={b.name} loading="lazy" />
                  </Link>
                ))}
              </div>
            </section>
            {storeHome && (
              <section aria-label={t("More Items")}>
                <Heading to="/shop" label={t("View All")}>
                  {t("More Items")}
                </Heading>
                <div className="product-grid four-cols">
                  {products
                    .filter((product) => !product.demo)
                    .map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                </div>
              </section>
            )}
            {companion && <TrustStrip />}
          </div>
        )}
        {classic && <TrustStrip />}
      </main>
    </>
  );
}
