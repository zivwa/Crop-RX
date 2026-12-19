import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { asset } from "../data";

import { resolveMediaUrl } from "../../commerce/services/api";
import { featureData } from "../../commerce/services/dealSlides";

const defaultSlides = [
  {
    image: "hero-farm-renewed",
    mobilePosition: "40% center",
    alt: "Farmer inspecting a healthy maize leaf in a sunlit field.",
    lines: ["Healthier Crops.", "Higher Yields."],
    description: "Complete agri inputs for your farm.",
    action: "Shop Farm Inputs",
    to: "/products",
  },
  {
    image: "hero-nutrition-renewed",
    mobilePosition: "48% center",
    alt: "Farmer holding a healthy seedling and rich soil beside vegetable rows.",
    lines: ["Crop Nutrition.", "Better Growth."],
    description: "Nutrition for better growth.",
    action: "Shop Fertilizers",
    to: "/category/fertilizers",
  },
  {
    image: "hero-harvest-renewed",
    mobilePosition: "64% center",
    alt: "Golden rice panicles in a thriving paddy field at sunrise.",
    lines: ["Farm Inputs.", "For Every Crop."],
    description: "From sowing to harvest.",
    action: "Explore Products",
    to: "/products",
  },
];

const DISPLAY_MS = 5000;
const TRANSITION_MS = 650;

export default function HeroCarousel({ banners }) {
  const managed = featureData.flatMap(([, title, description, action, to], index) => {
    const image = resolveMediaUrl(banners?.[index + 1]?.imageUrl);
    if (image && banners[index + 1].originalHero && defaultSlides[index]) {
      return [{ ...defaultSlides[index], image, managed: true }];
    }
    return image ? [{ image, managed: true, alt: title, lines: [title], description, action, to: to === "/crop-kits" ? "/crop-kit" : to, mobilePosition: "center" }] : [];
  });
  const slides = managed.length ? managed : defaultSlides;
  return <Carousel key={slides.map(item => item.image).join("|")} slides={slides} />;
}

function Carousel({ slides }) {
  const trackSlides = [slides.at(-1), ...slides, slides[0]];
  const [position, setPosition] = useState(1);
  const [animated, setAnimated] = useState(true);
  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const movementLock = useRef(false);
  const activeSlide = (position + slides.length - 1) % slides.length;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  function selectPosition(next) {
    if (movementLock.current) return;
    if (reducedMotion) {
      setAnimated(false);
      setPosition(((next + slides.length - 1) % slides.length) + 1);
      return;
    }
    movementLock.current = true;
    setAnimated(true);
    setMoving(true);
    setPosition(next);
  }

  useEffect(() => {
    if (slides.length < 2 || paused || hovered || focused || reducedMotion || moving) return;
    const timer = window.setTimeout(() => {
      movementLock.current = true;
      setAnimated(true);
      setMoving(true);
      setPosition((current) => current + 1);
    }, DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [position, paused, hovered, focused, reducedMotion, moving]);

  // Reset a cloned end slide without animation, so the loop has no visible jump.
  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(
      () => {
        if (position === 0 || position === slides.length + 1) {
          setAnimated(false);
          setPosition(position === 0 ? slides.length : 1);
        }
        movementLock.current = false;
        setMoving(false);
      },
      reducedMotion ? 0 : TRANSITION_MS,
    );
    return () => window.clearTimeout(timer);
  }, [position, moving, reducedMotion]);

  return (
    <section
      className="home-hero"
      aria-label="Featured farm inputs"
      aria-roledescription="carousel"
      data-active-slide={activeSlide + 1}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <div
        className="hero-track"
        style={{
          transform: `translateX(-${position * 100}%)`,
          transition:
            animated && !reducedMotion
              ? `transform ${TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
              : "none",
        }}
      >
        {trackSlides.map((item, index) => (
          <Link
            className="hero-slide"
            to={item.to}
            style={{ "--hero-mobile-position": item.mobilePosition }}
            key={`${item.image}-${index}`}
            aria-hidden={index !== position}
            inert={index !== position ? true : undefined}
          >
            <img
              src={item.managed ? item.image : asset(item.image)}
              alt={item.alt}
              fetchPriority={index === 1 ? "high" : "auto"}
            />
            <div className="farm-hero-copy">
              <h1>
                {item.lines[0]}
                <br />
                <span>{item.lines[1]}</span>
              </h1>
              <p>{item.description}</p>
              <span className="orange-button">
                {item.action} <ArrowRight size={17} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {slides.length > 1 && <>
      <button
        className="hero-prev"
        aria-label="Previous banner"
        onClick={() => selectPosition(position - 1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="hero-next"
        aria-label="Next banner"
        onClick={() => selectPosition(position + 1)}
      >
        <ChevronRight />
      </button>
      <div className="hero-dots">
        {slides.map((item, index) => (
          <button
            key={item.image}
            aria-label={`Show banner ${index + 1}`}
            aria-current={index === activeSlide ? "true" : undefined}
            className={index === activeSlide ? "active" : ""}
            onClick={() => selectPosition(index + 1)}
          />
        ))}
      </div>
      <button
        className="hero-rotation"
        aria-label={paused ? "Play banner slideshow" : "Pause banner slideshow"}
        onClick={() => {
          setPaused((current) => !current);
          if (paused) {
            setFocused(false);
            setHovered(false);
          }
        }}
      >
        {paused ? <Play size={14} /> : <Pause size={14} />}
      </button>
      </>}
    </section>
  );
}
