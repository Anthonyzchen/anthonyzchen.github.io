import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { EASE, DURATION, STAGGER, prefersReducedMotion } from "../../lib/motion";

/**
 * BrushStroke - Decorative ink brush stroke SVG
 */
const BrushStroke = ({ className = "" }) => (
  <svg
    width="60"
    height="8"
    viewBox="0 0 60 8"
    className={className}
  >
    <path
      d="M0 4 Q10 0 20 4 Q30 8 40 4 Q50 0 60 4"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

/** What to tell someone whose copy failed: touch has no keyboard shortcut. */
const manualCopyHint = () => {
  if (window.matchMedia("(pointer: coarse)").matches) return "Press and hold to copy";
  return /Mac/.test(navigator.platform || navigator.userAgent)
    ? "Press Cmd+C to copy"
    : "Press Ctrl+C to copy";
};

/**
 * Click to copy the address. "Copied" is laid over the address in the same
 * grid cell, so the row never changes width, and a polite live region says it
 * aloud. If the clipboard refuses (insecure context, permission), the address
 * is selected and the visitor is told which keys copy it: a click always gets
 * a visible answer.
 */
const CopyEmail = ({ email, className = "" }) => {
  const [status, setStatus] = useState("idle"); // idle | copied | manual
  const addressRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const resetAfter = (ms) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus("idle"), ms);
  };

  const fallBack = (error) => {
    console.warn("[CopyEmail] clipboard write failed:", { error });
    // The rejection can land after the footer has unmounted.
    if (!addressRef.current) return;
    const range = document.createRange();
    range.selectNodeContents(addressRef.current);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    setStatus("manual");
    resetAfter(5000);
  };

  const handleCopy = () => {
    if (!navigator.clipboard) {
      fallBack(new Error("Clipboard API unavailable"));
      return;
    }
    navigator.clipboard
      .writeText(email)
      .then(() => {
        setStatus("copied");
        resetAfter(2000);
      })
      .catch(fallBack);
  };

  const copied = status === "copied";

  return (
    <span className="relative inline-flex flex-col items-center">
      <button
        type="button"
        onClick={handleCopy}
        className={`grid cursor-pointer transition-colors duration-150 hover:text-vermillion ${className}`}
        aria-label={`Copy email address ${email}`}
      >
        <span
          ref={addressRef}
          className={`col-start-1 row-start-1 select-text transition-opacity duration-150 ${copied ? "opacity-0" : "opacity-100"}`}
        >
          {email}
        </span>
        <span
          aria-hidden="true"
          className={`col-start-1 row-start-1 transition-opacity duration-150 ${copied ? "opacity-100" : "opacity-0"}`}
        >
          Copied
        </span>
      </button>
      {/* Out of flow, so showing it moves nothing */}
      {status === "manual" && (
        <span className="absolute top-full mt-1 whitespace-nowrap text-xs text-brown/70">
          {manualCopyHint()}
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {copied
          ? "Email address copied"
          : status === "manual"
            ? `Address selected. ${manualCopyHint()}.`
            : ""}
      </span>
    </span>
  );
};

const Footer = () => {
  const footerRef = useRef(null);
  const contentRef = useRef(null);

  // Staggered entrance for footer content
  useGSAP(() => {
    if (!contentRef.current) return;
    if (prefersReducedMotion()) return;
    const elements = contentRef.current.children;

    gsap.fromTo(
      elements,
      { opacity: 0, y: 20, filter: "blur(3px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration: DURATION.base,
        stagger: STAGGER,
        ease: EASE,
        scrollTrigger: {
          trigger: footerRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      }
    );
  });

  const socialsData = [
    {
      href: "https://github.com/Anzchen",
      icon: "fa-github",
      label: "GitHub",
    },
    {
      href: "https://www.linkedin.com/in/anthonyzchen/",
      icon: "fa-linkedin",
      label: "LinkedIn",
    },
    {
      href: "https://www.instagram.com/anthonyzchen/",
      icon: "fa-instagram",
      label: "Instagram",
    },
    {
      href: "https://www.facebook.com/anthonyzchen.03",
      icon: "fa-facebook",
      label: "Facebook",
    },
    {
      href: "https://open.spotify.com/user/22bsi2i6c5v3vpb2uoxuias2a",
      icon: "fa-spotify",
      label: "Spotify",
    },
  ];

  return (
    <footer ref={footerRef} className="relative flex h-screen w-full flex-col overflow-hidden">
      {/* Faded painting background overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-painting bg-cover bg-center opacity-[0.04]"
        style={{ backgroundPosition: "center 30%" }}
      />

      {/* Main content section - grows to fill available space */}
      <div ref={contentRef} className="relative flex flex-1 flex-col items-center justify-center px-6 sm:px-8">
        {/* Heading */}
        <h2 className="mb-4 text-center font-Fraunces text-3xl font-light uppercase tracking-widest text-ink sm:text-4xl">
          Let's Connect
        </h2>

        {/* Decorative brush stroke */}
        <BrushStroke className="mb-6 text-vermillion/40" />

        {/* About text */}
        <p className="max-w-xl text-center text-sm leading-relaxed text-brown/80 sm:text-base">
          This portfolio reflects my journey as a developer and my connection to
          my Chinese and Taiwanese roots. Built with React, Tailwind CSS, GSAP,
          and three.js, it evolves alongside my growth.
        </p>

        {/* Social links - larger and more prominent */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          {socialsData.map((social, index) => (
            <a
              key={index}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit Anthony's ${social.label} profile`}
              className="group flex h-12 w-12 items-center justify-center rounded-full border border-brown/20 text-brown transition-[transform,background-color,border-color,color,box-shadow] duration-150 hover:-translate-y-1 hover:border-vermillion hover:bg-vermillion hover:text-beige hover:shadow-md"
            >
              <i
                className={`fa-brands ${social.icon} text-lg transition-transform duration-150 group-hover:scale-110`}
                aria-hidden="true"
              ></i>
            </a>
          ))}
        </div>

        {/* Contact info */}
        <div className="mt-12 flex flex-col items-center gap-4 text-center text-sm text-brown/70 sm:flex-row sm:gap-8">
          <CopyEmail email="anthonyzchen@yahoo.com" />
          <span className="hidden text-brown/30 sm:inline">|</span>
          <span>Boston & New York</span>
          <span className="hidden text-brown/30 sm:inline">|</span>
          {/* Reciprocal link — the studio footer points back here. */}
          <a
            href="https://azcstudios.com"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-150 hover:text-vermillion"
          >
            AZC Studios
          </a>
        </div>
      </div>

      {/* Bottom bar - fixed height at bottom */}
      <div className="relative border-t border-ink/10">
        <div className="px-6 py-4 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-xs text-brown/60 sm:flex-row">
            <p>
              <span className="mr-1">&copy;</span>
              {new Date().getFullYear()} AZC Studios LLC
            </p>
            <p className="font-medium text-ink/70">
              Software Engineering & App Development
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
