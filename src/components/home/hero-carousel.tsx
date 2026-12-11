"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HeroClip } from "@/components/home/hero-clip";
import { ArrowIcon } from "@/components/ui/arrow-icon";
import { FillButton } from "@/components/ui/fill-button";
import { accentHex, getCategory, projectHref, type Project } from "@/content/projects";
import { site } from "@/content/site";
import { useIntroReady } from "@/lib/hooks";
import { easeCine, easeOutExpo } from "@/lib/utils";

/** How long a slide stays when it has no playing clip (no clip, reduced motion, autoplay blocked). */
const AUTOPLAY_MS = 12000;
/** Moves on from a clip that has not played through by then (the clips are 10–13s). */
const CLIP_BACKSTOP_MS = 30000;
/** The wipe from one slide to the next. */
const SLIDE_TRANSITION_S = 1.4;

/**
 * Home: full-bleed showreel slider of the client's clips (PDF page 1). It runs from the nav to the
 * bottom of the screen, with the arrows and Download CV on top of the clip (client, 2026-12-04; the
 * PDF has them on a strip underneath). Each clip plays once through: the next slide's wipe starts
 * so that it ends as the clip does. Hovering the banner holds the current slide (its clip keeps
 * looping).
 * Phones (client, 2026-12-04, after nshaps.com): the slider fills the screen, with the name and the
 * menu button over its top (site-header.tsx); swiping changes the slide. No arrows (client,
 * 2026-12-02), no Download CV (it is in the menu) and no progress bar (client, 2026-12-04).
 * Coming back to home from another section starts the slider again from the first clip (client,
 * 2026-12-11). A project opened from the banner shows over the page, so closing it returns to the
 * same slide.
 */
export function HeroCarousel({ slides }: { slides: Project[] }) {
  // Next keeps the page mounted but hidden while another section is shown (React Activity), so the
  // slider would carry on where it was. Hiding the page runs this cleanup: the new key replaces the
  // slider while it is still hidden, so the page comes back on the first clip from its start.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Slider key={visit} slides={slides} />;
}

function Slider({ slides }: { slides: Project[] }) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  // Once the browser refuses to autoplay (e.g. iOS Low Power Mode), slides fall back to the timer.
  const [blocked, setBlocked] = useState(false);
  const ready = useIntroReady();
  const reduced = useReducedMotion();
  // A project opened from the banner shows over this page (its URL changes); the clip pauses and
  // the slide holds meanwhile.
  const onHome = usePathname() === "/";
  const progress = useMotionValue(0);
  const panned = useRef(false);
  const count = slides.length;
  const slide = slides[index];
  const category = getCategory(slide.category);
  const accent = accentHex[category?.accent ?? "sun"];
  const running = ready && onHome && !paused && count > 1;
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
    <section aria-roledescription="carousel" aria-label="Featured work" className="relative flex flex-1 flex-col">
      <div
        data-surface="dark"
        // Fills the rest of the screen under the nav, keeping at least 60% of its height; on phones,
        // all of it.
        className="relative w-full flex-1 touch-pan-y overflow-hidden bg-ink max-md:min-h-svh md:min-h-[max(60svh,420px)]"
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

        {/* Shading so what sits on the clip reads on any frame: the name and menu button at the top on
            phones, the arrows and Download CV at the bottom from tablets up. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-ink/50 to-transparent md:hidden" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-64 bg-linear-to-t from-ink/55 to-transparent md:block" />

        {/* The arrows at the content edges and Download CV between them, the page's gap above the
            bottom of the clip. Only they take clicks; the rest of the row opens the slide. */}
        <div className="container-site page-pb pointer-events-none absolute inset-x-0 bottom-0 hidden items-center justify-between gap-4 text-paper md:flex">
          <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="pointer-events-auto -m-3 p-3">
            <ArrowIcon direction="left" />
          </button>

          {/* md: so it outranks the size's own min-width (classes aren't merged). */}
          <FillButton href={site.cvPath} newTab tone="paper" className="pointer-events-auto md:min-w-[234px]">
            Download CV
          </FillButton>

          <button type="button" onClick={() => go(1)} aria-label="Next project" className="pointer-events-auto -m-3 p-3">
            <ArrowIcon />
          </button>
        </div>

        {/* Progress of the current slide. Not on phones (client, 2026-12-04). */}
        {running ? (
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 hidden h-[3px] origin-left md:block"
            style={{ background: accent, scaleX: progress }}
          />
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}: {slide.title}
      </p>
    </section>
  );
}
