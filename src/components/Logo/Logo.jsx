import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { EASE, DURATION, prefersReducedMotion } from "../../lib/motion";
import logoUrl from "../../assets/images/logo.png";

const Logo = () => {
  const logoRef = useRef();
  // Phones only (the class below is max-sm): the fixed seal sat on top of
  // the cards as they scrolled under it. It leaves on the way down and comes
  // back on any scroll up, which is also when someone reaches for "top".
  const [tucked, setTucked] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = null;
    const update = () => {
      frame = null;
      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) < 8) return; // ignore jitter and rubber-band bounce
      lastY = y;
      // Never tuck away a logo that has keyboard focus (WCAG 2.4.11).
      const focused = logoRef.current?.contains(document.activeElement);
      setTucked(dy > 0 && y > window.innerHeight * 0.5 && !focused);
    };
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // GSAP work runs inside useGSAP for proper context cleanup on unmount.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.set(".logo", { opacity: 0, y: -20 });
    },
    { scope: logoRef }
  );

  // Window event listener lives in a real useEffect — useGSAP discards
  // its callback's return value, so a listener registered there leaks.
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const playEntrance = () => {
      gsap.to(".logo", {
        opacity: 1,
        y: 0,
        duration: DURATION.base,
        ease: EASE,
        delay: 0.1,
      });
    };

    if (window.__preloaderDone) {
      playEntrance();
      return;
    }
    window.addEventListener("preloader:complete", playEntrance, { once: true });
    return () => window.removeEventListener("preloader:complete", playEntrance);
  }, []);

  // Through Lenis when it is running, so two smoothing systems never fight
  // over the same scroll position; an instant jump under reduced motion.
  const scrollToTop = () => {
    if (window.lenis) {
      window.lenis.scrollTo(0);
      return;
    }
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <div
      ref={logoRef}
      onFocus={() => setTucked(false)}
      className={`fixed left-4 top-3 z-30 transition-transform duration-200 ease-out motion-reduce:transition-none sm:left-6 sm:top-4 md:left-8 ${tucked ? "max-sm:-translate-y-[150%]" : ""}`}
    >
      <button
        className="logo flex min-h-11 min-w-11 cursor-pointer items-center justify-center"
        onClick={scrollToTop}
      >
        <img className="h-10 sm:h-12 md:h-14 lg:h-16" src={logoUrl} alt="logo - click to scroll to top" />
      </button>
    </div>
  );
};

export default Logo;
