"use client";

import { useIsPresent, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useEffectEvent, useRef } from "react";
import { MediaFrame } from "@/components/media/media-frame";
import type { Project } from "@/content/projects";

/** Screens that get a clip's 4K copy: wider than 1920px, or 1440px+ at 1.5x pixel density or more. */
const LARGE_SCREEN = "(min-width: 1921px), (min-width: 1440px) and (min-resolution: 1.5dppx)";

type Props = {
  project: Project;
  eager?: boolean;
  /** Play the clip. False while the intro runs and while a project is open over the page. */
  play: boolean;
  /** Seconds before the clip's end that count as its end (so the next slide's wipe ends with it). */
  endLead?: number;
  /** Set every frame to how much of the clip has played (0–1, up to the end above). */
  progress?: MotionValue<number>;
  /** Called on every frame once the clip reaches its end, until the slide changes. */
  onEnd?: () => void;
  /** Called if the browser refuses to autoplay video (e.g. iOS Low Power Mode). */
  onBlocked?: () => void;
};

/**
 * The home banner's clip: the client's own short MP4, muted, looping, with no controls, cropped to
 * fill the banner. Its first frame is the poster, so the banner shows the clip from the start
 * while it loads. Visitors who prefer reduced motion see that frame without playback, and a
 * project without a clip shows its still.
 */
export function HeroClip({ project, eager, play, endLead = 0, progress, onEnd, onBlocked }: Props) {
  const reduced = useReducedMotion();
  // A slide animating out stops reporting, so only the current clip drives the slider.
  const present = useIsPresent();
  const ref = useRef<HTMLVideoElement>(null);
  const clip = project.heroClip;
  const active = play && !reduced && !!clip;

  const blocked = useEffectEvent(() => onBlocked?.());
  const tick = useEffectEvent((video: HTMLVideoElement) => {
    const end = video.duration - endLead;
    if (!(end > 0)) return; // duration unknown until the metadata loads
    const played = Math.min(video.currentTime / end, 1);
    progress?.set(played);
    if (played === 1) onEnd?.();
  });

  // Play only while the banner is shown. The cleanup pauses it while a project is open over the page
  // (it resumes on closing) and when the visitor moves to another section: the home page stays
  // mounted there, hidden, and HeroCarousel starts the slider over for their return.
  useEffect(() => {
    const video = ref.current;
    if (!video || !active) return;
    video.muted = true; // browsers only autoplay muted video
    video.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotAllowedError") blocked();
    });
    return () => video.pause();
  }, [active]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !active || !present) return;
    let frame = 0;
    const loop = () => {
      tick(video);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active, present]);

  if (!clip) return <MediaFrame project={project} sizes="100vw" eager={eager} className="size-full" />;

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="auto"
      poster={clip.poster}
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
      tabIndex={-1}
      className="hero-clip pointer-events-none absolute inset-0 size-full bg-ink object-cover"
    >
      {clip.large ? <source src={clip.large} type="video/mp4" media={LARGE_SCREEN} /> : null}
      <source src={clip.src} type="video/mp4" />
    </video>
  );
}
