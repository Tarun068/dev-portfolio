"use client";

import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { sendMessage, type ContactField, type ContactState } from "@/app/contact/actions";
import { SplitText } from "@/components/motion/split-text";
import { FillButton } from "@/components/ui/fill-button";
import { cn, easeOutExpo } from "@/lib/utils";

const initialState: ContactState = { status: "idle" };

function Field({
  name,
  label,
  error,
  defaultValue,
  multiline,
  type = "text",
  autoComplete,
}: {
  name: ContactField;
  label: string;
  error?: string;
  defaultValue?: string;
  multiline?: boolean;
  type?: string;
  autoComplete?: string;
}) {
  const id = `contact-${name}`;
  const shared = {
    id,
    name,
    required: true,
    defaultValue,
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    className: cn(
      // No coloured focus outline or underline (client, 2026-12-02): the field being typed in gets a
      // slightly heavier edge in its own border colour instead. `contact-field` also stops browser
      // autofill from tinting it blue (globals.css).
      "contact-field block w-full border bg-transparent px-4 text-[18px] outline-none transition-[border-color,box-shadow] duration-300 lg:text-[21px]",
      error
        ? "border-flame focus:shadow-[inset_0_0_0_1px_var(--color-flame)]"
        : "border-ink focus:shadow-[inset_0_0_0_1px_var(--color-ink)]",
    ),
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[18px] lg:text-[21px]">
        {label} <span className="text-[14px] text-caption lg:text-[15px]">(Required)</span>
      </label>
      {multiline ? (
        <textarea {...shared} rows={5} maxLength={5000} data-lenis-prevent className={cn(shared.className, "h-[145px] resize-none py-3")} />
      ) : (
        <input {...shared} type={type} className={cn(shared.className, "h-[54px]")} />
      )}
      <AnimatePresence>
        {error ? (
          <motion.p
            id={`${id}-error`}
            className="mt-1.5 text-[14px] text-flame"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Fades a piece up into place, `delay` seconds after the message appears. */
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: easeOutExpo, delay },
});

/**
 * Shown in place of the form once the message is sent: the site's title style (Demi, with the
 * Contact page's green dot behind the first letter), a personal line, a divider drawing in like the
 * Films rows' and the usual black button to start again.
 */
function Sent({ name, email, onReset }: { name?: string; email?: string; onReset: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstName = name?.split(/\s+/)[0];
  const title = firstName ? `Thank you, ${firstName}!` : "Thank you!";

  // The form, and the Send button that had focus, are gone: move focus to the message so screen
  // readers announce it and keyboard users carry on from here.
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      className="flex flex-1 flex-col justify-center"
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: easeOutExpo }}
    >
      <motion.p className="text-[18px] text-caption lg:text-[21px]" {...rise(0.05)}>
        Message sent
      </motion.p>

      <h2
        ref={headingRef}
        tabIndex={-1}
        aria-describedby="contact-sent-note"
        className="relative isolate mt-3 text-[34px] font-semibold leading-[1.1] tracking-[-0.01em] outline-none [overflow-wrap:anywhere] sm:text-[42px] lg:text-[48px]"
      >
        <span className="sr-only">{title}</span>
        <span aria-hidden="true">
          <span className="relative inline-block">
            <motion.span
              className="absolute -left-[0.2em] -top-[0.14em] -z-10 size-[0.84em] rounded-full bg-leaf"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 240, damping: 13, delay: 0.45 }}
            />
            <SplitText text="Thank" delay={0.15} />
          </span>{" "}
          <SplitText text={title.slice("Thank ".length)} delay={0.15 + 5 * 0.028} />
        </span>
      </h2>

      <motion.p
        id="contact-sent-note"
        className="mt-5 max-w-[540px] text-[18px] leading-[1.4] lg:text-[21px]"
        {...rise(0.4)}
      >
        Your message is on its way. I’ll get back to you
        {email ? (
          <>
            {" "}
            {/* Kept in one piece (moves to the next line whole); only an address longer than the
                line itself breaks. */}
            at <span className="inline-block max-w-full font-medium [overflow-wrap:anywhere]">{email}</span>
          </>
        ) : null}{" "}
        as soon as I can.
      </motion.p>

      <motion.hr
        aria-hidden="true"
        className="mt-10 h-px w-full origin-left border-0 bg-ink"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, ease: easeOutExpo, delay: 0.55 }}
      />

      <motion.div className="mt-10" {...rise(0.7)}>
        <FillButton onClick={onReset}>Send another message</FillButton>
      </motion.div>
    </motion.div>
  );
}

function Form({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(sendMessage, initialState);
  const sent = state.status === "success";
  const boxRef = useRef<HTMLDivElement>(null);
  const [formHeight, setFormHeight] = useState<number>();

  // Remember how tall the form is, so the thank-you message takes exactly its space and the page
  // (which centres its content) doesn't jump when it appears.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || sent) return;
    const observer = new ResizeObserver(() => setFormHeight(box.offsetHeight));
    observer.observe(box);
    return () => observer.disconnect();
  }, [sent]);

  return (
    <div ref={boxRef} className="flex flex-col" style={sent ? { minHeight: formHeight } : undefined}>
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <Sent key="sent" name={state.values?.name} email={state.values?.email} onReset={onReset} />
        ) : (
          <motion.form
            key="form"
            action={formAction}
            noValidate
            // -mt-2: the first label's line box has ~8px of space above its capitals; pulling it up makes
            // the visible form (top of "Name" to the bottom of Send) what the page centres.
            className="-mt-2 flex flex-col gap-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.6, ease: easeOutExpo }}
          >
            <Field name="name" label="Name" autoComplete="name" error={state.errors?.name} defaultValue={state.values?.name} />
            <Field
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              error={state.errors?.email}
              defaultValue={state.values?.email}
            />
            <Field name="message" label="Message" multiline error={state.errors?.message} defaultValue={state.values?.message} />

            {/* Honeypot for bots */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <FillButton type="submit" disabled={pending}>
                {pending ? "Sending…" : "Send"}
              </FillButton>
              {state.message ? (
                <p role="alert" className="text-[15px] text-flame">
                  {state.message}
                </p>
              ) : null}
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Contact form (PDF page 12). Remounting via `key` starts a fresh form. */
export function ContactForm() {
  const [formKey, setFormKey] = useState(0);
  // Start fresh when the page is hidden by Activity, so a stale "Thank you" doesn't linger.
  useLayoutEffect(() => () => setFormKey((k) => k + 1), []);
  return <Form key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}
