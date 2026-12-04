"use client";

import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import {
  BurgerIcon,
  MobileMenu,
  clickedWithKeyboard,
  focusQuietly,
  menuButtonClass,
  nextMenuTint,
  quietFocusHandlers,
  type MenuExit,
} from "@/components/mobile-menu";
import { SiteName } from "@/components/site-name";
import { navItems } from "@/content/site";
import { accentHex, categories, categoryHref } from "@/content/projects";
import { useMediaQuery } from "@/lib/hooks";
import { cn, easeOutExpo } from "@/lib/utils";

// The Work sub-menu opens on hover (or focus) on every page as plain text under the Work tab.
const menuVariants = {
  show: {
    clipPath: "inset(0 0 0% 0)",
    transition: { duration: 0.45, ease: easeOutExpo, staggerChildren: 0.04, delayChildren: 0.05 },
  },
  hidden: {
    clipPath: "inset(0 0 100% 0)",
    transition: { duration: 0.3, ease: easeOutExpo, staggerChildren: 0.02, staggerDirection: -1 },
  },
};

function WorkMenu({ pathname, open }: { pathname: string; open: boolean }) {
  const listRef = useRef<HTMLUListElement>(null);

  // With no background behind the menu, an item that sits over a dark area (marked
  // data-surface="dark", e.g. the home slider) switches to light text so it stays readable.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const measure = () => {
      list.querySelectorAll<HTMLElement>("a").forEach((link) => {
        const r = link.getBoundingClientRect();
        const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const dark = under.some((el) => !list.contains(el) && el.closest('[data-surface="dark"]') !== null);
        link.toggleAttribute("data-on-dark", dark);
      });
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.ul
          ref={listRef}
          key="work-menu"
          className="absolute right-0 top-full z-30 hidden flex-col items-end pt-2 md:flex"
          initial="hidden"
          animate="show"
          exit="hidden"
          variants={menuVariants}
        >
          {categories.map((c) => {
            const href = categoryHref(c.slug);
            const isActive = pathname.startsWith(href);
            return (
              <motion.li
                key={c.slug}
                variants={{
                  hidden: { opacity: 0, x: 16, filter: "blur(4px)" },
                  show: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: 0.45, ease: easeOutExpo } },
                }}
              >
                <Link
                  href={href}
                  prefetch
                  className="group/item relative flex items-center gap-2 whitespace-nowrap py-[2px] text-[17px] leading-[1.45] transition-colors duration-300 data-on-dark:text-paper lg:text-[21px]"
                >
                  {isActive ? (
                    <motion.span
                      layoutId="work-menu-dot"
                      className="size-2 rounded-full"
                      style={{ background: accentHex[c.accent] }}
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    />
                  ) : (
                    <span
                      className="size-2 scale-0 rounded-full transition-transform duration-300 group-hover/item:scale-100"
                      style={{ background: accentHex[c.accent] }}
                    />
                  )}
                  <span className="transition-transform duration-300 group-hover/item:-translate-x-1">{c.title}</span>
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>
      ) : null}
    </AnimatePresence>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  // The page in the main slot. Opening a project over a page changes the address but not this, so the
  // header underneath the viewer stays as it was.
  const segment = useSelectedLayoutSegment();
  const section = segment === null ? "/" : `/${segment}`;
  const onHome = section === "/";
  const onWork = section === "/work";
  const activeHref = navItems.find((n) => n.href === section)?.href;

  // Hover dropdown for Work. Keyed to the pathname so it closes after navigating.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const workOpen = openAt === pathname;

  // Phones, home page (client, 2026-12-04): the header sits over the full-screen clips, with a burger
  // for the full-screen menu instead of the nav. Like the Work dropdown, the menu belongs to the
  // address it was opened at, so it closes once a page chosen in it is shown.
  const wide = useMediaQuery("(min-width: 768px)");
  const phoneHome = onHome && !wide;
  const burgerRef = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState<{
    at: string;
    origin: { x: number; y: number };
    tint: string;
    /** Opened with a tap, not the keyboard. */
    tapped: boolean;
  } | null>(null);
  const [menuExit, setMenuExit] = useState<MenuExit>("close");
  const menuOpen = menu !== null && menu.at === pathname && !wide;

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenuExit("close");
    setMenu({
      at: pathname,
      origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
      tint: nextMenuTint(),
      tapped: !clickedWithKeyboard(e),
    });
  };
  const closeMenu = (keyboard: boolean) => {
    setMenuExit("close");
    setMenu(null);
    focusQuietly(burgerRef.current, !keyboard);
  };

  return (
    // The gap under the header is measured from the bottom of the nav, like the client PDF: side by side,
    // the row is exactly as tall as the nav (54px) and the taller name + tagline block hangs into the gap.
    <header
      className={cn(
        "container-site relative z-40 py-(--page-edge)",
        // Over the clips: white, and only the name and burger take taps (the rest goes to the slide).
        onHome && "max-md:pointer-events-none max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:text-paper",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-5 md:h-[54px] md:flex-row md:items-start md:justify-between",
          onHome && "max-md:flex-row max-md:items-start max-md:justify-between",
        )}
      >
        <SiteName className="pointer-events-auto" taglineClassName={onHome ? "max-md:text-paper/80" : undefined} />

        <nav aria-label="Main" className={cn(onHome && "max-md:hidden")}>
          <ul className="relative grid grid-cols-4 border border-ink">
            {navItems.map((item) => {
              const isActive = activeHref === item.href;
              const isWork = item.href === "/work";
              return (
                <li
                  key={item.href}
                  className="relative"
                  onPointerEnter={isWork ? () => setOpenAt(pathname) : undefined}
                  onPointerLeave={isWork ? () => setOpenAt(null) : undefined}
                  onFocus={isWork ? () => setOpenAt(pathname) : undefined}
                  onKeyDown={isWork ? (e) => e.key === "Escape" && setOpenAt(null) : undefined}
                  onBlur={
                    isWork
                      ? (e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenAt(null);
                        }
                      : undefined
                  }
                >
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex h-[46px] items-center justify-center text-[16px] transition-colors duration-300 sm:h-[52px] md:w-[140px] lg:w-[162px] lg:text-[21px]",
                      isActive ? "text-paper" : "text-ink",
                    )}
                  >
                    {isActive ? (
                      <motion.span
                        // Not shared while the nav is hidden (phone home), so on the next page the
                        // block appears in place rather than flying in from the corner.
                        layoutId={phoneHome ? undefined : "nav-active"}
                        className="absolute -inset-px bg-ink"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    ) : null}
                    <span className="relative z-10">
                      {item.label}
                    </span>
                  </Link>
                  {isWork ? <WorkMenu pathname={pathname} open={workOpen} /> : null}
                </li>
              );
            })}
          </ul>

          {/* Small screens: the Work sub-navigation sits in the flow as a scrollable row. */}
          {onWork ? (
            <ul className="-mx-4 mt-3 flex gap-5 overflow-x-auto px-4 pb-1 text-[15px] [scrollbar-width:none] md:hidden">
              {categories.map((c) => {
                const href = categoryHref(c.slug);
                const isActive = pathname.startsWith(href);
                return (
                  <li key={c.slug} className="shrink-0">
                    <Link href={href} prefetch className={cn("flex items-center gap-1.5", !isActive && "text-ink/60")}>
                      <span
                        className={cn("size-1.5 rounded-full transition-transform", isActive ? "scale-100" : "scale-0")}
                        style={{ background: accentHex[c.accent] }}
                      />
                      {c.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </nav>

        {onHome ? (
          <button
            ref={burgerRef}
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "site-menu" : undefined}
            onClick={openMenu}
            className={cn(menuButtonClass, "md:hidden")}
            {...quietFocusHandlers}
          >
            <BurgerIcon />
          </button>
        ) : null}
      </div>

      <AnimatePresence custom={menuExit} onExitComplete={() => setMenu(null)}>
        {menuOpen ? (
          <MobileMenu
            key="menu"
            activeHref={activeHref}
            origin={menu.origin}
            tint={menu.tint}
            quietFocus={menu.tapped}
            onClose={closeMenu}
            onNavigate={() => setMenuExit("navigate")}
          />
        ) : null}
      </AnimatePresence>
    </header>
  );
}
