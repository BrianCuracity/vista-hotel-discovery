import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./_HotelHeroCarousel.css";

const illustrativeScenes = [
  { src: "/__mockup/images/curated-results/architecture.jpg", label: "architecture and design" },
  { src: "/__mockup/images/curated-results/dining.jpg", label: "dining" },
  { src: "/__mockup/images/curated-results/wellness-pool.jpg", label: "wellness" },
  { src: "/__mockup/images/curated-results/adventure-forest.jpg", label: "outdoor adventure" },
];

function DiscoveryImage({ src, alt, fallbackLabel }: { src: string; alt: string; fallbackLabel: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="hd-image-fallback" role="img" aria-label={fallbackLabel}><span>{fallbackLabel}</span></div>;
  return <img className="hd-image" src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

export function HotelHeroCarousel({ image, hotel }: { image: string; hotel: string }) {
  const slides = [
    { src: image, label: illustrativeScenes.find(scene => scene.src === image)?.label ?? "hotel experience" },
    ...illustrativeScenes.filter(scene => scene.src !== image).slice(0, 3),
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const activeSlide = slides[activeIndex];

  function showSlide(index: number) {
    setActiveIndex((index + slides.length) % slides.length);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(activeIndex + 1);
    }
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" || (event.target as HTMLElement).closest("button")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) showSlide(activeIndex + (dx < 0 ? 1 : -1));
  }

  return (
    <section className="db-hotel-hero" aria-label={`Illustrative image carousel for ${hotel}`} onKeyDown={onKeyDown}>
      <figure className="db-hotel-hero-image" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { pointerStart.current = null; }}>
        <DiscoveryImage
          key={activeSlide.src}
          src={activeSlide.src}
          alt={`Illustrative ${activeSlide.label} scene, not a photograph of ${hotel}`}
          fallbackLabel="Illustrative image unavailable"
        />
        <figcaption>Illustrative image · not this property</figcaption>
        <div className="db-hotel-hero-controls" aria-label="Image navigation">
          <button type="button" className="db-hero-arrow" aria-label="Show previous image" onClick={() => showSlide(activeIndex - 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <span className="db-hero-counter" aria-live="polite" aria-atomic="true">{activeIndex + 1} / {slides.length}</span>
          <button type="button" className="db-hero-arrow" aria-label="Show next image" onClick={() => showSlide(activeIndex + 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
      </figure>
      <div className="db-hero-pager" role="group" aria-label="Choose an illustrative image">
        {slides.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            className="db-hero-dot"
            aria-label={`Show image ${index + 1} of ${slides.length}: illustrative ${slide.label}`}
            aria-pressed={activeIndex === index}
            onClick={() => showSlide(index)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
