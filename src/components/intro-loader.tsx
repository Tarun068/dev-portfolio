"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOGO_HEIGHT, LOGO_PATHS, LOGO_ROWS, LOGO_VIEWBOX, LOGO_WIDTH } from "@/components/brand/logo-paths";
import { site } from "@/content/site";
import { markIntroReady } from "@/lib/hooks";
import { easeCine } from "@/lib/utils";

const STORAGE_KEY = "dp-intro-seen";
/**
 * The intro's timeline, counted from when the logo starts animating (first paint). Halved
 * (client, 2026-12-02) from a 2.3s wait plus a 0.95s lift: the client's 1s logo animation is
 * unchanged, then a short hold and a quicker lift, so the site is fully shown after ~1.75s.
 */
const LOGO_MS = 1000;
const HOLD_MS = 150;
const LIFT_S = 0.6;

/** Runs before paint (in <head>) so returning visitors in the same session never see the loader. */
export const introSkipScript = `try{if(sessionStorage.getItem("${STORAGE_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-intro-seen","")}catch(e){}`;

/**
 * Keeps the logo's horizontal edges on whole screen pixels, so they stay sharp on scaled displays
 * (e.g. Windows at 125%), where a plain 250px logo would land between pixels and look soft:
 * each of the logo's six rows becomes a whole number of device pixels and its top edge is
 * nudged onto a pixel boundary.
 */
function usePixelSnap(ref: React.RefObject<SVGSVGElement | null>) {
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const cssWidth = window.innerWidth >= 640 ? 250 : 170;
      const row = Math.max(1, Math.round((cssWidth * dpr * LOGO_HEIGHT) / LOGO_WIDTH / LOGO_ROWS));
      const height = (row * LOGO_ROWS) / dpr;
      svg.style.height = `${height}px`;
      svg.style.width = `${(height * LOGO_WIDTH) / LOGO_HEIGHT}px`;
      svg.style.translate = "";
      const top = svg.getBoundingClientRect().top * dpr;
      svg.style.translate = `0 ${(Math.round(top) - top) / dpr}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref]);
}

/**
 * The client's DP logo animation (DP Anime.mp4), rebuilt in CSS: the "d" slides down the diagonal
 * cut from the upper left and the "P" up from the lower right while both fade in, settling after 1s.
 * The keyframes are in globals.css (animate-logo-in-*); being plain CSS, they start on first paint.
 */
function LogoIntro() {
  const svgRef = useRef<SVGSVGElement>(null);
  usePixelSnap(svgRef);

  return (
    <svg
      ref={svgRef}
      viewBox={LOGO_VIEWBOX}
      role="img"
      aria-label={site.name}
      className="w-[170px] shrink-0 overflow-visible sm:w-[250px]"
    >
      <path d={LOGO_PATHS.left} fill="currentColor" className="animate-logo-in-left" />
      <path d={LOGO_PATHS.right} fill="currentColor" className="animate-logo-in-right" />
    </svg>
  );
}

export function IntroLoader() {
  const [show, setShow] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (document.documentElement.hasAttribute("data-intro-seen")) {
      markIntroReady();
      const t = window.setTimeout(() => setShow(false), 0);
      return () => window.clearTimeout(t);
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    // The logo's CSS animation starts on first paint, before this script runs, so wait only for
    // what is left of it (a slow connection, or development mode, can make this run late).
    const played = overlayRef.current?.querySelector("path")?.getAnimations()[0]?.currentTime;
    const elapsed = typeof played === "number" ? played : 0;
    const t = window.setTimeout(
      () => {
        setShow(false);
        markIntroReady();
      },
      Math.max(0, LOGO_MS + HOLD_MS - elapsed),
    );
    return () => window.clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          ref={overlayRef}
          key="intro"
          data-intro
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink text-paper"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: LIFT_S, ease: easeCine }}
        >
          <LogoIntro />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
