"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { cn, easeOutExpo } from "@/lib/utils";

function RotatingTagline({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => (i + 1) % site.taglines.length), 4200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className={cn("relative block h-[1.35em] overflow-hidden text-[16px] text-caption sm:text-[19px] lg:text-[21px]", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          className="block whitespace-nowrap"
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.7, ease: easeOutExpo }}
        >
          {site.taglines[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The name and rotating tagline at the top left of every page, linking home. */
export function SiteName({
  className,
  taglineClassName,
  onClick,
}: {
  className?: string;
  taglineClassName?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link href="/" onClick={onClick} className={cn("group block w-fit", className)} aria-label={`${site.name} — home`}>
      <span className="block text-[34px] font-semibold leading-[1] tracking-[-0.01em] sm:text-[40px] lg:text-[48px]">
        {site.name.split("").map((ch, i) => (
          <span
            key={i}
            className="inline-block transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-[0.12em]"
            style={{ transitionDelay: `${i * 22}ms` }}
          >
            {ch === " " ? " " : ch}
          </span>
        ))}
      </span>
      <RotatingTagline className={taglineClassName} />
    </Link>
  );
}
