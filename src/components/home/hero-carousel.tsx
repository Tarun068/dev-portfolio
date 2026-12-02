"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { HeroClip } from "@/components/home/hero-clip";
import { ArrowIcon } from "@/components/ui/arrow-icon";
import { FillButton } from "@/components/ui/fill-button";
import { accentHex, getCategory, projectHref, type Project } from "@/content/projects";
import { site } from "@/content/site";
import { useIntroReady, useMediaQuery } from "@/lib/hooks";
import { easeCine, easeOutExpo } from "@/lib/utils";

/** How long a slide stays when it has no playing clip (no clip, reduced motion, autoplay blocked). */
const AUTOPLAY_MS = 12000;
/** Moves on from a clip that has not played through by then (the clips are 10–13s). */
const CLIP_BACKSTOP_MS = 30000;
/** The wipe from one slide to the next. */
const SLIDE_TRANSITION_S = 1.4;

/**
 * Home: full-bleed showreel slider of the client's clips, with arrows and Download CV underneath
 * (PDF page 1). Each clip plays once through: the next slide's wipe starts so that it ends as the
 * clip does. Hovering the banner holds the current slide (its clip keeps looping).
 * Phones (client, 2026-12-02) get no slider and no arrows, only a smaller Download CV under the
 * nav; the slider isn't even rendered there, so no clip is downloaded.
 */
export function HeroCarousel({ slides }: { slides: Project[] }) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  // Once the browser refuses to autoplay (e.g. iOS Low Power Mode), slides fall back to the timer.
  const [blocked, setBlocked] = useState(false);
  const ready = useIntroReady();
  const reduced = useReducedMotion();
  // Tablets and up. False on the server, so the slider only ever mounts in a wide browser.
  const wide = useMediaQuery("(min-width: 768px)");
  // A project opened from the banner shows over this page (its URL changes); the clip pauses and
  // the slide holds meanwhile.
  const onHome = usePathname() === "/";
  const progress = useMotionValue(0);
  const panned = useRef(false);
  const count = slides.length;
  const slide = slides[index];
  const category = getCategory(slide.category);
  const accent = accentHex[category?.accent ?? "sun"];
  const running = wide && ready && onHome && !paused && count > 1;
  const clipTimed = !!slide.heroClip && !reduced && !blocked;

  const go = (step: number) => setSlide(([i]) => [(i + step + count) % count, step]);
  // Advance from a given slide only, so repeated end signals never skip a slide.
  const advanceFrom = (from: number) =>
    setSlide((current) => (current[0] === from ? [(from + 1) % count, 1] : current));

  useEffect(() => {
    progress.set(0);
  }, [index, progress]);

  // Timer for slides without a playing clip. A clip drives its own slide (and progress bar); the
  // long backstop only moves on if it never plays through (e.g. it fails to load).
  useEffect(() => {
    if (!running) return;
    const bar = clipTimed ? null : animate(progress, 1, { duration: AUTOPLAY_MS / 1000, ease: "linear" });
    const t = window.setTimeout(() => setSlide(([i]) => [(i + 1) % count, 1]), clipTimed ? CLIP_BACKSTOP_MS : AUTOPLAY_MS);
    return () => {
      bar?.stop();
      window.clearTimeout(t);
    };
  }, [index, running, clipTimed, count, progress]);

  return (
    <section
      aria-roledescription={wide ? "carousel" : undefined}
      aria-label={wide ? "Featured work" : undefined}
      className="flex flex-1 flex-col"
    >
      <div
        data-surface="dark"
        // Fills the rest of the screen, keeping at least 60% of its height. Not on phones.
        className="relative hidden w-full flex-1 touch-pan-y overflow-hidden bg-ink md:block md:min-h-[max(60svh,420px)]"
        onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        {wide ? (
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
                  <HeroClip
                    project={slide}
                    eager={index === 0}
                    play={ready && onHome}
                    endLead={SLIDE_TRANSITION_S}
                    progress={progress}
                    onEnd={() => {
                      if (running) advanceFrom(index);
                    }}
                    onBlocked={() => setBlocked(true)}
                  />
                </motion.div>
              </Link>
            </motion.div>
          </AnimatePresence>
        ) : null}

        {/* Progress of the current slide */}
        {running ? (
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[3px] origin-left"
            style={{ background: accent, scaleX: progress }}
          />
        ) : null}
      </div>

      {/* The page's one gap everywhere, as in the PDF: nav to slider, slider to button, button to the
          bottom of the page. On phones the button follows the nav directly (the header's gap). */}
      <div className="container-site page-pb flex items-center justify-center gap-4 md:justify-between md:pt-(--page-edge)">
        <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="-m-3 hidden p-3 md:inline-block">
          <ArrowIcon direction="left" />
        </button>

        <FillButton href={site.cvPath} download size="phone-small" className="md:min-w-[234px]">
          Download CV
        </FillButton>

        <button type="button" onClick={() => go(1)} aria-label="Next project" className="-m-3 hidden p-3 md:inline-block">
          <ArrowIcon />
        </button>
      </div>

      {wide ? (
        <p className="sr-only" aria-live="polite">
          Slide {index + 1} of {count}: {slide.title}
        </p>
      ) : null}
    </section>
  );
}
