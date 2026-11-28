import { cn } from "@/lib/utils";

/** Thin long arrow from the PDF (left/right). */
export function ArrowIcon({ direction = "right", className }: { direction?: "left" | "right"; className?: string }) {
  return (
    <svg
      viewBox="0 0 34 16"
      fill="none"
      aria-hidden="true"
      className={cn("h-4 w-[34px]", direction === "left" && "-scale-x-100", className)}
    >
      <path d="M0 8h32M25 1l7 7-7 7" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Speaker: with sound waves when on, crossed out when off. */
export function SoundIcon({ on, className }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 20 16" fill="none" aria-hidden="true" className={cn("h-4 w-5", className)}>
      <path d="M1 5.5h3.5L9 1.5v13l-4.5-4H1z" fill="currentColor" />
      {on ? (
        <path d="M12 5.2a3.5 3.5 0 0 1 0 5.6M14.5 2.8a7 7 0 0 1 0 10.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <path d="M12.5 5.5l5 5M17.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={cn("size-3.5", className)}>
      <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
