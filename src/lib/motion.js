import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(CustomEase);

/**
 * Shared motion system.
 *
 * Every animation on the site draws from these tokens so motion reads as
 * one hand, not many. Import EASE / DURATION / STAGGER instead of writing
 * ad-hoc easing strings and durations.
 */

/**
 * The one signature easing. "Ink settle" — a quick, decisive commit that
 * drifts to rest, the way a loaded brush settles into paper.
 */
CustomEase.create("inkSettle", "M0,0 C0.16,1,0.3,1,1,1");
export const EASE = "inkSettle";

/** The same curve for CSS transitions, so CSS and GSAP move identically. */
export const EASE_CSS = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * One duration scale. Animations pick a step — never an ad-hoc number.
 *
 * Two tiers. `hover` and `slide` answer the visitor's own input (a pointer
 * over a card, an arrow click) and must stay snappy: feedback past ~150ms
 * reads as lag. `fast` / `base` / `slow` are for reveals and the hero, where
 * a slower settle suits the painting.
 */
export const DURATION = {
  hover: 0.15,
  slide: 0.3,
  fast: 0.4,
  base: 0.7,
  slow: 1.1,
};

/** One stagger rhythm for grouped reveals. */
export const STAGGER = 0.08;

/**
 * True when the visitor asked the OS for less motion. The CSS kill-switch in
 * index.css only reaches CSS transitions, so every GSAP / JS motion checks
 * this instead.
 */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
