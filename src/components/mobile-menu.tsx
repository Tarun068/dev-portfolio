"use client";

import Link from "next/link";
import { useLenis } from "lenis/react";
import { motion, useIsPresent, useReducedMotion, type Variants } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { SplitText } from "@/components/motion/split-text";
import { SiteName } from "@/components/site-name";
import { FillButton } from "@/components/ui/fill-button";
import { accentHex } from "@/content/projects";
import { navItems, site } from "@/content/site";
import { easeCine, easeOutExpo } from "@/lib/utils";

/** How the menu leaves: closing back into its button, or fading over the page just opened. */
export type MenuExit = "close" | "navigate";

/** Each time the menu opens, the next brand colour sweeps in just ahead of the white panel. */
const tints = [accentHex.sun, accentHex.flame, accentHex.sky, accentHex.leaf];
let tintCursor = 0;
export const nextMenuTint = () => tints[tintCursor++ % tints.length];

/** Each page's colour, shown as the title dot behind its first letter (in the brand's order). */
const itemAccent: Record<string, string> = {
  "/": accentHex.sun,
  "/work": accentHex.flame,
  "/bio": accentHex.sky,
  "/contact": accentHex.leaf,
};

/**
 * The box of the burger and of the menu's close button, so one sits exactly on the other: a 48px
 * target with the icon's right edge on the content edge, level with the middle of the name's capitals.
 * Focus moved onto either after a tap shows no ring (see focusQuietly).
 */
export const menuButtonClass =
  "pointer-events-auto -mr-[11px] -mt-[7px] flex size-12 shrink-0 items-center justify-center";

/** A click made with the keyboard (Enter or Space): no click count and no pointer behind it. */
export const clickedWithKeyboard = (e: React.MouseEvent) =>
  e.detail === 0 && !(e.nativeEvent as Partial<PointerEvent>).pointerType;

/**
 * Opening and closing the menu moves focus between the burger and the close button. After a tap the
 * browser may still draw its focus ring there (the client wants no blue outlines), so the ring is
 * hidden until a key is pressed; keyboard users get it as usual. Set inline, so no stylesheet can
 * bring it back.
 */
export function focusQuietly(el: HTMLElement | null, quiet: boolean) {
  if (!el) return;
  el.style.outline = quiet ? "none" : "";
  el.focus({ preventScroll: true });
}

export const quietFocusHandlers = {
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
    e.currentTarget.style.outline = "";
  },
  onBlur: (e: React.FocusEvent<HTMLElement>) => {
    e.currentTarget.style.outline = "";
  },
};

export function BurgerIcon() {
  return (
    <svg viewBox="0 0 26 16" fill="none" aria-hidden="true" className="h-4 w-[26px]">
      <path d="M0 1h26M0 8h26M0 15h26" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-5">
      <path d="M2 2l16 16M18 2L2 18" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

type Point = { x: number; y: number };

const circle = (radius: string, { x, y }: Point) => `circle(${radius} at ${x}px ${y}px)`;

/**
 * A layer that grows out of the menu button as a circle and shrinks back into it. 150% of the
 * screen's (normalised) diagonal covers it from any point. Leaving for another page, it fades instead.
 */
const sweep = (origin: Point, openDelay: number, closeDelay: number): Variants => ({
  hidden: { clipPath: circle("0%", origin) },
  shown: { clipPath: circle("150%", origin), transition: { duration: 0.7, ease: easeCine, delay: openDelay } },
  exit: (how: MenuExit) =>
    how === "navigate"
      ? { opacity: 0, transition: { duration: 0.4, ease: "easeOut" } }
      : { clipPath: circle("0%", origin), transition: { duration: 0.55, ease: easeCine, delay: closeDelay } },
});

const fade: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.3 } },
};

/** Fades a piece up into place once the panel is in. */
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: { duration: 0.15 } },
  transition: { duration: 0.8, ease: easeOutExpo, delay },
});

type Props = {
  /** The nav item of the page underneath, which shows its dot. */
  activeHref?: string;
  /** The menu button's centre (viewport px). */
  origin: Point;
  /** The brand colour that sweeps in first. */
  tint: string;
  /** Opened with a tap rather than the keyboard: no focus ring on the close button. */
  quietFocus: boolean;
  /** `keyboard`: closed with a key (Esc, or Enter on a control), so focus returns visibly. */
  onClose: (keyboard: boolean) => void;
  /** A link to another page was chosen: the menu stays until that page is shown, then fades. */
  onNavigate: () => void;
};

/**
 * Full-screen phone menu, after nshaps.com (client, 2026-12-04) in the site's own look: it opens out
 * of the burger as a circle (a brand colour leading the white panel), the name stays where it was
 * with a close button over the burger, and the pages are set as large centred titles (Work without
 * its categories, client 2026-12-04). The current page carries its coloured dot, as the page titles
 * do. Download CV sits at the bottom (the phone home has no button of its own).
 */
export function MobileMenu({ activeHref, origin, tint, quietFocus, onClose, onNavigate }: Props) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const closeRef = useRef<HTMLButtonElement>(null);
  // The link just tapped: its dot lights up while its page loads.
  const [chosen, setChosen] = useState<string | null>(null);
  const lenis = useLenis();

  // Focus the close button and freeze the page underneath while the menu is open.
  useEffect(() => {
    focusQuietly(closeRef.current, quietFocus);
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
    };
  }, [quietFocus]); // set once, when the menu opens

  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    return () => lenis.start();
  }, [lenis]);

  const onEscape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && present) onClose(true);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onEscape(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // A link to the page already underneath just closes the menu.
  const follow = (href: string, here: boolean) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (here) {
      e.preventDefault();
      onClose(clickedWithKeyboard(e));
      return;
    }
    setChosen(href);
    onNavigate();
  };

  // Keep Tab inside the menu.
  const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"));
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  return (
    <div
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="pointer-events-auto fixed inset-0 md:hidden"
      onKeyDown={trapTab}
    >
      {reduced ? null : (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: tint }}
          variants={sweep(origin, 0, 0.2)}
          initial="hidden"
          animate="shown"
          exit="exit"
        />
      )}

      <motion.div
        data-lenis-prevent
        className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain bg-paper text-ink"
        variants={reduced ? fade : sweep(origin, 0.07, 0.12)}
        initial="hidden"
        animate="shown"
        exit="exit"
      >
        {/* The header row again, in ink: the name where it was, the close button over the burger. */}
        <div className="container-site shrink-0 py-(--page-edge)">
          <div className="flex items-start justify-between">
            <SiteName onClick={follow("/", activeHref === "/")} />
            <motion.button
              ref={closeRef}
              type="button"
              aria-label="Close menu"
              onClick={(e) => present && onClose(clickedWithKeyboard(e))}
              className={menuButtonClass}
              {...quietFocusHandlers}
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.7, ease: easeOutExpo, delay: 0.2 }}
            >
              <CrossIcon />
            </motion.button>
          </div>
        </div>

        <motion.nav
          aria-label="Menu"
          className="flex flex-1 flex-col items-center justify-center px-4"
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
        >
          <ul className="flex flex-col items-center gap-3">
            {navItems.map((item, i) => {
              const here = item.href === activeHref;
              const lit = chosen ? chosen === item.href : here;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    aria-label={item.label}
                    aria-current={here ? "page" : undefined}
                    onClick={follow(item.href, here)}
                    className="relative isolate text-[42px] font-semibold leading-[1.2] tracking-[-0.01em]"
                  >
                    <motion.span
                      aria-hidden="true"
                      // Where the page titles have it (their 0.14em above the box, less this line
                      // height's extra 0.05em).
                      className="absolute -left-[0.2em] -top-[0.09em] -z-10 size-[0.84em] rounded-full"
                      style={{ background: itemAccent[item.href] }}
                      initial={{ scale: 0 }}
                      animate={{ scale: lit ? 1 : 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 16, delay: lit && !chosen ? 0.6 : 0 }}
                    />
                    <SplitText text={item.label} delay={0.3 + i * 0.07} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </motion.nav>

        <motion.div className="container-site page-pb flex shrink-0 justify-center pt-(--page-edge)" {...rise(0.65)}>
          <FillButton href={site.cvPath} download size="phone-small">
            Download CV
          </FillButton>
        </motion.div>
      </motion.div>
    </div>
  );
}
