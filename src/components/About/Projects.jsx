import { useRef, useEffect, useState, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectAnimation } from "./animations";
import { ProjectCard } from "../ui";
import projectsData from "../../data/projects.json";
import { EASE, prefersReducedMotion } from "../../lib/motion";

// Import project images
import project1Url from "../../assets/images/Project1_Cover1280.png";
import project2Url from "../../assets/images/Project2_Cover1280.png";
import project5Url from "../../assets/images/Project5_Cover1280.png";
import project6Url from "../../assets/images/Project6_Cover1280.png";

// Import poster images
import poster1Url from "../../assets/images/p1.png";
import poster2Url from "../../assets/images/p2_pic1.png";

const projectImages = {
  project1: project1Url,
  project2: project2Url,
  project5: project5Url,
  project6: project6Url,
};

const projectPosters = {
  project1: poster1Url,
  project2: poster2Url,
};

const cardCount = projectsData.length;

/**
 * Phones: cards are min(76vw, 400px) with a 16px gap and snap to centre, so
 * ~30px of each neighbour shows at the edges (the cut-off card is the
 * "there's more" cue). The track's padding is half the leftover width, so the
 * first and last cards can still centre.
 *
 * From sm up: 400px cards with a 48px gap snap to the page gutter instead.
 * Centring there left half the screen empty beside the first card; aligned to
 * the gutter the row fills from the left and the last visible card is cut by
 * the right edge.
 */
const CARD_CLASS = "w-[76vw] max-w-[400px] shrink-0 snap-center sm:snap-start";
const TRACK_PADDING_CLASS =
  "px-[calc(50%_-_min(38vw,200px))] sm:px-gutter sm:scroll-px-gutter";

/** Matches the sm breakpoint where cards switch to start alignment. */
const isStartAligned = () => window.matchMedia("(min-width: 640px)").matches;

/**
 * ArrowButton - steps the carousel one card. Disabled at either end: there is
 * no loop, so an arrow that can't move shouldn't look like it can.
 */
const ArrowButton = ({ direction, onClick, disabled, buttonRef }) => (
  <button
    ref={buttonRef}
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex h-11 w-11 items-center justify-center rounded-full text-brown/70 transition-colors duration-150 hover:text-vermillion disabled:cursor-default disabled:text-brown/25 disabled:hover:text-brown/25"
    aria-label={direction === "left" ? "Previous project" : "Next project"}
  >
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d={direction === "left" ? "M10 19l-7-7m0 0l7-7m-7 7h18" : "M14 5l7 7m0 0l-7 7m7-7H3"}
      />
    </svg>
  </button>
);

/**
 * Projects - native scroll-snap carousel.
 *
 * The browser owns the scrolling: swipe, trackpad and keyboard all work, and
 * snap-mandatory guarantees every flick lands on a whole card. Each project is
 * rendered once, so screen readers and Tab meet four cards, not twelve. The
 * arrows and the counter only read and drive the native scroll position.
 */
const Projects = () => {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const headerRef = useRef(null);
  const cleanupRef = useRef(null);
  const leftArrowRef = useRef(null);
  const rightArrowRef = useRef(null);
  // Everything the controls show, read from the native scroll position:
  //   index   card on the snap line, which the arrows step from
  //   first/last  range of cards fully on screen, which the counter reports
  //               (a phone shows one, "2 / 4"; a laptop about three, "1–3 / 4")
  //   atStart/atEnd  whether the track can scroll further that way. Arrows are
  //               disabled from these, never from `index`: on wide screens the
  //               track's whole travel can be less than half a card, so the
  //               snap-line card never changes and an index rule would leave
  //               both arrows dead.
  //   fits    every card is on screen; the controls have nothing to do
  const [nav, setNav] = useState({
    index: 0,
    first: 0,
    last: 0,
    atStart: true,
    atEnd: false,
    fits: false,
  });
  // The card a press is heading to while the smooth scroll is in flight.
  // `nav.index` only updates once the scroll passes the midpoint, so a second
  // quick press would otherwise step from the stale card and be lost.
  const targetRef = useRef(null);

  const getCards = () =>
    trackRef.current ? trackRef.current.querySelectorAll("[data-card]") : [];

  /** Scroll card `i` onto the snap line (gutter on desktop, centre on phones). */
  const goTo = useCallback((i) => {
    const track = trackRef.current;
    const cards = getCards();
    const target = cards[Math.max(0, Math.min(cardCount - 1, i))];
    if (!track || !target) return;
    const left = isStartAligned()
      ? target.offsetLeft - (parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0)
      : target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
    track.scrollTo({
      left,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  // ── Counter: the card nearest the snap line ──────────────────────────
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = null;

    const measure = () => {
      frame = null;
      const start = isStartAligned();
      const line = start
        ? track.scrollLeft + (parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0)
        : track.scrollLeft + track.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      getCards().forEach((card, i) => {
        const anchor = start ? card.offsetLeft : card.offsetLeft + card.offsetWidth / 2;
        const d = Math.abs(anchor - line);
        if (d < best) {
          best = d;
          nearest = i;
        }
      });
      const left = track.scrollLeft - 1;
      const right = track.scrollLeft + track.clientWidth + 1;
      const visible = [];
      getCards().forEach((card, i) => {
        if (card.offsetLeft >= left && card.offsetLeft + card.offsetWidth <= right) {
          visible.push(i);
        }
      });
      const next = {
        index: nearest,
        first: visible.length ? visible[0] : nearest,
        last: visible.length ? visible[visible.length - 1] : nearest,
        atStart: track.scrollLeft <= 2,
        atEnd: track.scrollLeft >= track.scrollWidth - track.clientWidth - 2,
        // Every card fully on screen (around 1920px the track still has a
        // few px of padding to scroll, which isn't worth two arrows).
        fits: visible.length === cardCount,
      };
      // Bail out unless something changed, so a swipe doesn't re-render the
      // section (and all four cards) on every frame.
      setNav((prev) =>
        Object.keys(next).every((k) => prev[k] === next[k]) ? prev : next
      );
    };

    // Once scrolling has been quiet for a moment, any press in flight has
    // landed: later presses step from where the track actually is.
    let settle = null;
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(measure);
      clearTimeout(settle);
      settle = setTimeout(() => {
        targetRef.current = null;
      }, 150);
    };

    // A sideways trackpad swipe belongs to the carousel. Lenis listens on
    // window and, being vertical-only, still claims any wheel event carrying a
    // stray bit of deltaY, so it scrolled the page and the track never moved
    // (measured). Stopping a horizontal-dominant wheel here keeps it from
    // reaching Lenis; without preventDefault the browser scrolls the track.
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
    };

    measure();
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      clearTimeout(settle);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // ── Arrow hint: one nudge when the section first comes into view ─────
  // A signifier should be short and then stop; an endless bounce pulls the
  // eye off the cards it is pointing at.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let tl;
    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top 60%",
      once: true,
      onEnter: () => {
        tl = gsap
          .timeline({ defaults: { duration: 0.25, ease: EASE } })
          .to(leftArrowRef.current, { x: -6 }, 0)
          .to(rightArrowRef.current, { x: 6 }, 0)
          .to([leftArrowRef.current, rightArrowRef.current], { x: 0 }, 0.25);
      },
    });
    return () => {
      trigger.kill();
      tl?.kill();
    };
  }, []);

  // ── Header scroll animation ─────────────────────────────────────────
  const createAnimations = useCallback(() => {
    if (cleanupRef.current) cleanupRef.current();
    cleanupRef.current = projectAnimation(sectionRef.current, headerRef.current);
  }, []);

  useEffect(() => {
    const id = setTimeout(createAnimations, 0);
    return () => {
      clearTimeout(id);
      if (cleanupRef.current) cleanupRef.current();
    };
  }, [createAnimations]);

  // ── Resize: rebuild the header's scroll trigger for the new layout ────
  useEffect(() => {
    let timeout;
    let lastW = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        createAnimations();
      }, 250);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timeout);
    };
  }, [createAnimations]);

  /** One card forward (+1) or back (-1), from the card already being headed to. */
  const step = (dir) => {
    if (dir > 0 ? nav.atEnd : nav.atStart) return;
    const from = targetRef.current ?? nav.index;
    const to = Math.max(0, Math.min(cardCount - 1, from + dir));
    targetRef.current = to;
    goTo(to);
  };

  const onTrackKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <section ref={sectionRef} className="relative overflow-hidden">
      {/* Faded painting background */}
      <div
        className="pointer-events-none absolute inset-0 bg-painting bg-cover bg-center opacity-[0.03]"
        style={{ backgroundPosition: "center 70%" }}
      />

      <div className="relative flex h-screen flex-col pb-10 pt-6 md:pb-14 md:pt-8">
        {/* Header */}
        <div ref={headerRef} className="shrink-0 px-4 pb-4 text-center sm:px-8 md:pb-6">
          <h2 className="mb-2 font-Fraunces text-3xl font-light uppercase tracking-wider text-ink sm:text-4xl md:text-5xl">
            Featured Projects
          </h2>

          <div className="mb-3 flex justify-center">
            <svg
              width="60"
              height="8"
              viewBox="0 0 60 8"
              className="text-vermillion/40"
              aria-hidden="true"
            >
              <path
                d="M0 4 Q10 0 20 4 Q30 8 40 4 Q50 0 60 4"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <p className="mx-auto hidden max-w-2xl text-base text-brown/70 sm:block sm:text-lg">
            A selection of projects showcasing my work in web development,
            data analysis, and interactive applications.
          </p>
        </div>

        {/* Native scroller. `relative` makes it the cards' offsetParent, so
            offsetLeft measures from the track. */}
        <div className="relative min-h-0 flex-1">
          <div
            ref={trackRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="Projects"
            tabIndex={0}
            onKeyDown={onTrackKeyDown}
            className={`scrollbar-hide relative flex h-full snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain py-4 outline-none focus-visible:ring-2 focus-visible:ring-brown/30 sm:gap-12 ${TRACK_PADDING_CLASS}`}
          >
            {projectsData.map((project, i) => (
              <div
                key={project.id}
                data-card
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${cardCount}: ${project.title}`}
                className={CARD_CLASS}
              >
                <ProjectCard
                  project={project}
                  imageUrl={projectImages[project.id]}
                  posterUrl={projectPosters[project.id]}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Controls sit below the track at every width, never over a card.
            Hidden (space kept) when every card already fits on screen. */}
        <div
          className={`flex shrink-0 items-center justify-center gap-4 pt-3 ${nav.fits ? "invisible" : ""}`}
        >
          <ArrowButton
            buttonRef={leftArrowRef}
            direction="left"
            onClick={() => step(-1)}
            disabled={nav.atStart}
          />
          <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-brown/70">
            {nav.first === nav.last ? nav.first + 1 : `${nav.first + 1}–${nav.last + 1}`} / {cardCount}
          </span>
          <ArrowButton
            buttonRef={rightArrowRef}
            direction="right"
            onClick={() => step(1)}
            disabled={nav.atEnd}
          />
        </div>
      </div>
    </section>
  );
};

export default Projects;
