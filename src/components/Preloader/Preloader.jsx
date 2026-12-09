import { useRef, useLayoutEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import WaterReveal from "./WaterReveal";
import { prefersReducedMotion } from "../../lib/motion";

/**
 * The full rain reveal is a first-impression moment, so it plays once per
 * browser session. Repeat visits (reloads, a second look at the link) get a
 * short fade instead of sitting through it again.
 */
const REVEAL_KEY = "azc:revealed";

const hasRevealed = () => {
  try {
    return window.sessionStorage.getItem(REVEAL_KEY) === "1";
  } catch (error) {
    // Storage blocked (private mode, sandboxed frame): play the full reveal.
    console.warn("[Preloader] could not read reveal flag:", { error });
    return false;
  }
};

const markRevealed = () => {
  try {
    window.sessionStorage.setItem(REVEAL_KEY, "1");
  } catch (error) {
    console.warn("[Preloader] could not record reveal flag:", { error });
  }
};

const Preloader = () => {
  const preloaderRef = useRef(null);
  const [isRevealing, setIsRevealing] = useState(true);
  // Decided once on mount: reduced motion or a reveal already seen this
  // session both get the quick fade.
  const [quick] = useState(() => prefersReducedMotion() || hasRevealed());
  const lenisRef = useRef(null);
  const handoffTimer = useRef(null);
  const handoffCleanup = useRef(null);
  const tickerRef = useRef(null);

  useLayoutEffect(() => {
    // This preloader instance has not completed yet — reset the handoff flag
    // so section entrances (Hero) wait for THIS reveal, not a prior one.
    // Matters on back-navigation, when Preloader remounts and replays.
    window.__preloaderDone = false;

    // The ink scene almost always finishes compiling before the reveal ends,
    // so record it rather than only listening — by the time the reveal calls
    // back, the event has usually already fired.
    window.__sceneReady = false;
    const markSceneReady = () => {
      window.__sceneReady = true;
    };
    window.addEventListener("scene:ready", markSceneReady, { once: true });

    // Disable browser's automatic scroll restoration
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }

    // Force scroll to top on page load/refresh
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    // Belt-and-suspenders: catch any browser scroll restoration after layout
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
    });

    // On beforeunload, set scroll to 0 so the browser saves position as 0
    const handleBeforeUnload = () => {
      window.scrollTo(0, 0);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    // Initialize Lenis for smooth scrolling — but not under reduced motion,
    // where scroll smoothing is itself the motion the visitor opted out of.
    // Everything that touches window.lenis already guards for its absence.
    if (!prefersReducedMotion()) {
      lenisRef.current = new Lenis({
        lerp: 0.1, // Default smooth scrolling
        wheelMultiplier: 1,
        touchMultiplier: 2,
      });
      // Stop scrolling during preloader
      lenisRef.current.stop();
    }

    // Expose Lenis instance globally for other components to access
    window.lenis = lenisRef.current;

    // Prevent scrolling during preloader
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("scene:ready", markSceneReady);
      // Cancel any pending handoff first: it calls back into the Lenis
      // instance destroyed on the next line.
      handoffCleanup.current?.();
      handoffCleanup.current = null;
      if (tickerRef.current) {
        gsap.ticker.remove(tickerRef.current);
        tickerRef.current = null;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      window.lenis = null;
    };
  }, []);

  /**
   * Hold the reveal until the backdrop has drawn its first frame, so the
   * water effect never unveils an empty canvas. The timeout is the important
   * half: a slow or failed WebGL init must not strand the page behind the
   * preloader.
   */
  const handleRevealComplete = () => {
    if (window.__sceneReady) {
      finishHandoff();
      return;
    }

    let done = false;
    const proceed = () => {
      if (done) return;
      done = true;
      clearTimeout(handoffTimer.current);
      handoffTimer.current = null;
      window.removeEventListener("scene:ready", proceed);
      finishHandoff();
    };

    /**
     * Tracked on a ref so unmount can cancel it. Left loose, the timer fires
     * after the effect cleanup has already destroyed the Lenis instance, and
     * finishHandoff then calls start() and on("scroll") against it.
     */
    handoffTimer.current = setTimeout(proceed, 1500);
    handoffCleanup.current = () => {
      clearTimeout(handoffTimer.current);
      handoffTimer.current = null;
      window.removeEventListener("scene:ready", proceed);
    };
    window.addEventListener("scene:ready", proceed, { once: true });
  };

  const finishHandoff = () => {
    setIsRevealing(false);
    markRevealed();

    // Hide preloader
    if (preloaderRef.current) {
      preloaderRef.current.style.display = "none";
    }

    // Re-enable scrolling
    document.body.style.overflow = "";

    // Start Lenis smooth scrolling
    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.on("scroll", ScrollTrigger.update);

      // Tracked so unmount can remove it: left registered, it would call
      // into a destroyed (now null) Lenis on every frame.
      tickerRef.current = (time) => {
        lenisRef.current?.raf(time * 1000);
      };
      gsap.ticker.add(tickerRef.current);

      gsap.ticker.lagSmoothing(0);
    }

    // Hand off to section entrance animations (e.g. Hero) — a real signal
    // instead of a blind timer, so they stay correct if this duration changes.
    window.__preloaderDone = true;
    window.dispatchEvent(new Event("preloader:complete"));
  };

  return (
    <div ref={preloaderRef}>
      {isRevealing && (
        <WaterReveal
          onComplete={handleRevealComplete}
          duration={2500}
          quick={quick}
        />
      )}
    </div>
  );
};

export default Preloader;
