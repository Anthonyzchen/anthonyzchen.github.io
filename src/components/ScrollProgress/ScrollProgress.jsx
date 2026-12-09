import { useEffect, useRef } from "react";

/**
 * A 2px ink line across the top edge that fills as the page scrolls.
 *
 * The document scrollbar is hidden to keep the painting clean, which left no
 * sign of how far down a reader is on a long page with a pinned horizontal
 * section. This restores that without a grey bar over the artwork. It stays
 * hidden over the hero and fades in once the reader is under way.
 */
const ScrollProgress = () => {
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let frame = null;

    const update = () => {
      frame = null;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.transform = `scaleX(${progress})`;
      bar.style.opacity = y > window.innerHeight * 0.5 ? "1" : "0";
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] origin-left bg-ink/50 opacity-0 transition-opacity duration-150"
      style={{ transform: "scaleX(0)" }}
    />
  );
};

export default ScrollProgress;
