"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import { cn, easeOutExpo } from "@/lib/utils";

const fills = ["var(--color-sun)", "var(--color-flame)", "var(--color-sky)", "var(--color-leaf)"];
let fillCursor = 0;

const sizes = {
  default: "h-[54px] min-w-[168px] px-10 text-[18px] lg:text-[21px]",
  // Smaller on phones (the phone menu), the usual size from tablets up.
  "phone-small": "h-[42px] px-6 text-[16px] md:h-[54px] md:px-10 md:text-[18px] lg:text-[21px]",
};

const tones = {
  ink: "bg-ink text-paper",
  // White, for buttons over dark media (the home banner).
  paper: "bg-paper text-ink",
};

type Common = { children: React.ReactNode; className?: string; size?: keyof typeof sizes; tone?: keyof typeof tones };
type AsLink = Common & {
  href: string;
  /** Open in a new tab: the CV, so the PDF shows in the browser instead of downloading (client, 2026-12-05). */
  newTab?: boolean;
  type?: never;
  disabled?: never;
  onClick?: never;
};
type AsButton = Common & {
  href?: undefined;
  newTab?: never;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
};

/** Block button (black, or white over media); hovering floods it with the next brand colour from the pointer position. */
export function FillButton(props: AsLink | AsButton) {
  const [fill, setFill] = useState({ x: 0, y: 0, color: fills[0], on: false });

  const track = (on: boolean) => (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const next = on ? fills[fillCursor++ % fills.length] : null;
    setFill((f) => ({ x, y, on, color: next ?? f.color }));
  };

  const className = cn(
    "group relative inline-flex items-center justify-center overflow-hidden transition-colors duration-300",
    tones[props.tone ?? "ink"],
    sizes[props.size ?? "default"],
    "disabled:cursor-not-allowed disabled:opacity-60",
    fill.on && "text-ink",
    props.className,
  );

  const content = (
    <>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: fill.x, top: fill.y, background: fill.color }}
        initial={false}
        animate={{ scale: fill.on ? 1 : 0 }}
        transition={{ duration: 0.55, ease: easeOutExpo }}
      />
      <span className="relative z-10">
        {props.children}
        {props.newTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </span>
    </>
  );

  const handlers = { onPointerEnter: track(true), onPointerLeave: track(false) };

  if (props.href !== undefined) {
    // A new tab or another site gets a plain link: Link is for this site's own pages (it would treat a
    // file such as the CV as one).
    if (props.newTab || !props.href.startsWith("/")) {
      return (
        <a
          href={props.href}
          target={props.newTab ? "_blank" : undefined}
          rel={props.newTab ? "noopener" : undefined}
          className={className}
          {...handlers}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={props.href} className={className} {...handlers}>
        {content}
      </Link>
    );
  }

  return (
    <button type={props.type ?? "button"} disabled={props.disabled} onClick={props.onClick} className={className} {...handlers}>
      {content}
    </button>
  );
}
