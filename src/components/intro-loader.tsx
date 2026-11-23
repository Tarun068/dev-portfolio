"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOGO_HEIGHT, LOGO_PATHS, LOGO_ROWS, LOGO_VIEWBOX, LOGO_WIDTH } from "@/components/brand/logo-paths";
import { site } from "@/content/site";
import { markIntroReady } from "@/lib/hooks";
import { easeCine } from "@/lib/utils";

const STORAGE_KEY = "dp-intro-seen";
/** The logo animates for 1s, then holds until the screen lifts away. */
const INTRO_MS = 2300;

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

  useEffect(() => {
    if (document.documentElement.hasAttribute("data-intro-seen")) {
      markIntroReady();
      const t = window.setTimeout(() => setShow(false), 0);
      return () => window.clearTimeout(t);
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    const t = window.setTimeout(() => {
      setShow(false);
      markIntroReady();
    }, INTRO_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="intro"
          data-intro
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink text-paper"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 0.95, ease: easeCine }}
        >
          <LogoIntro />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
