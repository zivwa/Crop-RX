import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ProductGallery({ product, photos, wishButton }) {
  const [photo, setPhoto] = useState(0);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef(null);
  const dragRef = useRef(null);
  const indexRef = useRef(0);
  const widthRef = useRef(0);
  const multiple = photos.length > 1;

  useEffect(() => {
    const track = trackRef.current;
    const resize = () => {
      widthRef.current = track.clientWidth;
      track.scrollTo({ left: indexRef.current * track.clientWidth, behavior: "instant" });
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function selectPhoto(index) {
    const next = Math.max(0, Math.min(photos.length - 1, index));
    indexRef.current = next;
    setPhoto(next);
    trackRef.current?.scrollTo({ left: next * trackRef.current.clientWidth, behavior: "instant" });
  }

  function startDrag(event) {
    // Touch uses the browser's native horizontal scrolling and momentum.
    if (!multiple || event.pointerType === "touch" || event.button !== 0) return;
    const track = event.currentTarget;
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scrollLeft: track.scrollLeft,
      active: false,
    };
    track.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(event.clientY - drag.y)) {
      drag.active = true;
      event.currentTarget.style.scrollSnapType = "none";
      setDragging(true);
    }
    if (drag.active) {
      event.preventDefault();
      event.currentTarget.scrollLeft = drag.scrollLeft - dx;
    }
  }

  function endDrag(event, cancelled = false) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const track = event.currentTarget;
    dragRef.current = null;
    track.style.scrollSnapType = "";
    setDragging(false);
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    if (drag.active) {
      const distance = event.clientX - drag.x;
      const step = !cancelled && Math.abs(distance) >= Math.min(60, track.clientWidth * .2)
        ? (distance < 0 ? 1 : -1) : 0;
      selectPhoto(Math.round(drag.scrollLeft / track.clientWidth) + step);
    }
  }

  function handleKey(event) {
    if (!multiple) return;
    const next = { ArrowLeft: photo - 1, ArrowRight: photo + 1, Home: 0, End: photos.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPhoto(next);
  }

  return (
    <div className="product-gallery" role="region" aria-label="Product photo gallery" aria-roledescription={multiple ? "carousel" : undefined}>
      <div className="thumbnails">
        {photos.map((src, index) => (
          <button
            type="button"
            key={`${src}-${index}`}
            className={photo === index ? "active" : ""}
            onClick={() => selectPhoto(index)}
            aria-current={photo === index ? "true" : undefined}
            aria-label={`View product image ${index + 1}`}
          >
            <img src={src} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className="main-product-photo plain-photo has-image-slider">
        <div
          className={`product-image-track${dragging ? " is-dragging" : ""}`}
          ref={trackRef}
          tabIndex={multiple ? 0 : undefined}
          role="group"
          aria-label="Product images"
          onKeyDown={handleKey}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={event => endDrag(event, true)}
          onLostPointerCapture={event => endDrag(event, true)}
          onScroll={event => {
            const track = event.currentTarget;
            if (!track.clientWidth || track.clientWidth !== widthRef.current) return;
            const index = Math.max(0, Math.min(photos.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
            indexRef.current = index;
            setPhoto(index);
          }}
        >
          {photos.map((src, index) => (
            <div className="product-image-slide" key={`${src}-${index}`} aria-hidden={photo !== index}>
              <img src={src} alt={`${product.name}, image ${index + 1} of ${photos.length}`} draggable={false} loading={index === 0 ? "eager" : "lazy"} />
            </div>
          ))}
        </div>
        {wishButton}
        {photo === 0 && product.badge && <span className="bestseller">{product.badge}</span>}
        {multiple && (
          <>
            <button type="button" className="product-gallery-arrow previous" aria-label="Previous product image" disabled={photo === 0} onClick={() => selectPhoto(photo - 1)}><ChevronLeft size={22} /></button>
            <button type="button" className="product-gallery-arrow next" aria-label="Next product image" disabled={photo === photos.length - 1} onClick={() => selectPhoto(photo + 1)}><ChevronRight size={22} /></button>
            <span className="product-gallery-position" role="status" aria-live="polite" aria-atomic="true">{photo + 1} / {photos.length}</span>
          </>
        )}
      </div>
    </div>
  );
}
