"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { HeroClip } from "@/components/home/hero-clip";
import { ArrowIcon, SoundIcon } from "@/components/ui/arrow-icon";
import { FillButton } from "@/components/ui/fill-button";
import { accentHex, getCategory, projectHref, type Project } from "@/content/projects";
import { site } from "@/content/site";
import { useIntroReady } from "@/lib/hooks";
import { easeCine, easeOutExpo } from "@/lib/utils";

/** Each slide's clip plays for this long before the next one. */
const AUTOPLAY_MS = 12000;
/** The wipe from one slide to the next. */
const SLIDE_TRANSITION_S = 1.4;

/** Home: full-bleed showreel slider of autoplaying clips, with arrows and Download CV underneath (PDF page 1). */
export function HeroCarousel({ slides }: { slides: Project[] }) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  // Clips autoplay muted (browsers require it); the Sound button turns sound on for every clip.
  const [sound, setSound] = useState(false);
  const ready = useIntroReady();
  // A project opened from the banner shows over this page (its URL changes); keep the banner silent
  // and on the same slide meanwhile, so it never plays under the viewer's own video.
  const onHome = usePathname() === "/";
  const panned = useRef(false);
  const count = slides.length;
  const slide = slides[index];
  const category = getCategory(slide.category);
  const accent = accentHex[category?.accent ?? "sun"];

  const go = (step: number) => setSlide(([i]) => [(i + step + count) % count, step]);

  useEffect(() => {
    if (!ready || paused || !onHome || count < 2) return;
    const t = window.setTimeout(() => setSlide(([i]) => [(i + 1) % count, 1]), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [index, ready, paused, onHome, count]);

  return (
    <section aria-roledescription="carousel" aria-label="Featured work" className="flex flex-1 flex-col">
      <div
        data-surface="dark"
        // Fills the rest of the screen, keeping at least 60% of its height (56% on phones).
        className="relative min-h-[max(56svh,280px)] w-full flex-1 touch-pan-y overflow-hidden bg-ink md:min-h-[max(60svh,420px)]"
        onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={slide.slug}
            custom={direction}
            className="absolute inset-0"
            variants={{
              enter: (d: number) => ({ clipPath: d > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }),
              center: { clipPath: "inset(0 0% 0 0%)", x: "0%" },
              exit: (d: number) => ({ x: d > 0 ? "-25%" : "25%", clipPath: "inset(0 0% 0 0%)" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: SLIDE_TRANSITION_S, ease: easeCine }}
            onPanStart={() => {
              panned.current = true;
            }}
            onPanEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 60) go(info.offset.x < 0 ? 1 : -1);
              window.setTimeout(() => {
                panned.current = false;
              }, 0);
            }}
          >
            <Link
              href={projectHref(slide)}
              scroll={false}
              prefetch
              draggable={false}
              className="group block size-full"
              aria-label={`Play ${slide.title}`}
              onClickCapture={(e) => {
                if (panned.current) e.preventDefault();
              }}
            >
              <motion.div
                className="size-full"
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.8, ease: easeOutExpo }}
              >
                <HeroClip project={slide} eager={index === 0} muted={!sound || !onHome} />
              </motion.div>
            </Link>
          </motion.div>
        </AnimatePresence>

        {/* Sound toggle, bottom right at the content edge. Outside the slide link, so it never opens the project. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
          <div className="container-site flex justify-end pb-4 md:pb-6">
            <button
              type="button"
              onClick={() => setSound((s) => !s)}
              aria-pressed={sound}
              aria-label={sound ? "Turn sound off" : "Turn sound on"}
              className="pointer-events-auto flex h-10 items-center gap-2 rounded-full bg-ink/45 px-4 text-[15px] text-paper backdrop-blur-sm transition-colors hover:bg-ink/70 md:text-[17px]"
            >
              <SoundIcon on={sound} />
              {sound ? "Sound on" : "Sound off"}
            </button>
          </div>
        </div>

        {/* Autoplay progress */}
        {ready && !paused && count > 1 ? (
          <motion.span
            key={index}
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[3px] origin-left"
            style={{ background: accent }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: AUTOPLAY_MS / 1000, ease: "linear" }}
          />
        ) : null}
      </div>

      {/* The page's one gap everywhere, as in the PDF: nav to slider, slider to button, button to the
          bottom of the page. */}
      <div className="container-site page-pb flex items-center justify-between gap-4 pt-(--page-edge)">
        <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="-m-3 p-3">
          <ArrowIcon direction="left" />
        </button>

        <FillButton href={site.cvPath} download className="min-w-[200px] md:min-w-[234px]">
          Download CV
        </FillButton>

        <button type="button" onClick={() => go(1)} aria-label="Next project" className="-m-3 p-3">
          <ArrowIcon />
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}: {slide.title}
      </p>
    </section>
  );
}
