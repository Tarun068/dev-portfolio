"use client";

import { useIsPresent, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { MediaFrame } from "@/components/media/media-frame";
import type { Project } from "@/content/projects";
import { cn } from "@/lib/utils";

const YT_ORIGIN = "https://www.youtube-nocookie.com";
/** If a player never reports that it started (blocked messages etc.), show it anyway after this. */
const REVEAL_FALLBACK_MS = 4000;

const noopSubscribe = () => () => {};

function youtubeSrc(id: string, start?: number) {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1", // browsers only autoplay muted video; sound is turned on afterwards with a click
    controls: "0",
    loop: "1",
    playlist: id, // required for a single video to loop
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    iv_load_policy: "3",
    disablekb: "1",
    fs: "0",
    enablejsapi: "1", // lets us hear when it plays and turn its sound on/off
    origin: window.location.origin,
  });
  if (start) params.set("start", String(start));
  return `${YT_ORIGIN}/embed/${id}?${params}`;
}

/** True when a YouTube player's message says it is playing (state 1). */
function isPlayingMessage(raw: unknown) {
  if (typeof raw !== "string") return false;
  try {
    const data = JSON.parse(raw);
    return (
      (data?.event === "onStateChange" && data.info === 1) ||
      (data?.event === "infoDelivery" && data.info?.playerState === 1)
    );
  } catch {
    return false;
  }
}

function youtubeCommand(frame: HTMLIFrameElement | null, func: string, args: unknown[] = []) {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, channel: "widget" }), YT_ORIGIN);
}

type Props = {
  project: Project;
  eager?: boolean;
  /** Keep the clip silent (the default; the banner's Sound button turns it off). */
  muted?: boolean;
};

/**
 * The home banner's clip: the project's own video, looping, cropped to fill the banner like an
 * image would be (no poster is shown, per the client). The banner stays dark until the clip
 * actually plays, then it fades in. It always starts muted, because browsers block autoplay with
 * sound; `muted={false}` (after the visitor clicks Sound) unmutes it. Uses a short MP4 loop
 * (`previewSrc`) when a project has one, otherwise its YouTube or Vimeo video (Vimeo stays muted).
 * Visitors who prefer reduced motion get the still.
 */
export function HeroClip({ project, eager, muted = true }: Props) {
  const reduced = useReducedMotion();
  // False on the server and during hydration, true in the browser afterwards.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  // A slide that is animating out goes silent at once, so two clips never play sound together.
  const present = useIsPresent();
  const silent = muted || !present;
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const kind = reduced ? null : project.previewSrc ? "mp4" : project.youtubeId ? "youtube" : project.vimeoId ? "vimeo" : null;
  const src =
    !mounted || !kind || kind === "mp4"
      ? null
      : kind === "youtube"
        ? youtubeSrc(project.youtubeId!, project.clipStart)
        : `https://player.vimeo.com/video/${project.vimeoId}?background=1&dnt=1${project.clipStart ? `#t=${project.clipStart}s` : ""}`;

  // Load the player only while the banner is shown. The home page stays mounted (hidden) when the
  // visitor moves to another page, and a hidden player would keep streaming (and, unmuted, playing
  // sound) there; blanking it on hide stops that, and it starts again when the page is shown.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const video = videoRef.current;
    if (frame && src) frame.src = src;
    video?.play().catch(() => {});
    return () => {
      if (frame) frame.src = "about:blank";
      video?.pause();
      setPlaying(false);
    };
  }, [src]);

  // YouTube: subscribe to the player's state messages and reveal the clip once it plays.
  useEffect(() => {
    if (kind !== "youtube") return;
    const frame = frameRef.current;
    if (!frame) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.contentWindow && isPlayingMessage(e.data)) setPlaying(true);
    };
    const listen = () =>
      frame.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: project.slug, channel: "widget" }), YT_ORIGIN);
    window.addEventListener("message", onMessage);
    frame.addEventListener("load", listen);
    const fallback = window.setTimeout(() => setPlaying(true), REVEAL_FALLBACK_MS);
    return () => {
      window.removeEventListener("message", onMessage);
      frame.removeEventListener("load", listen);
      window.clearTimeout(fallback);
    };
  }, [kind, src, project.slug]);

  // Sound on/off. Unmuting is allowed because the visitor clicked the Sound button.
  useEffect(() => {
    if (kind === "youtube" && playing) {
      if (silent) {
        youtubeCommand(frameRef.current, "mute");
      } else {
        youtubeCommand(frameRef.current, "unMute");
        youtubeCommand(frameRef.current, "setVolume", [100]);
      }
    }
    if (kind === "mp4" && videoRef.current) videoRef.current.muted = silent;
  }, [kind, playing, silent]);

  // Before mounting (server render) nothing is decided yet: keep the dark banner.
  if (!mounted) return <div className="absolute inset-0 bg-ink" />;

  if (!kind) return <MediaFrame project={project} sizes="100vw" eager={eager} className="size-full" />;

  const reveal = cn("transition-opacity duration-700", playing ? "opacity-100" : "opacity-0");

  if (kind === "mp4") {
    return (
      <video
        ref={videoRef}
        src={project.previewSrc}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={cn("absolute inset-0 size-full object-cover", reveal)}
      />
    );
  }

  return (
    // A size container, so the 16:9 player can be sized to cover it (like object-fit: cover),
    // then scaled up a little more to keep the players' own edges and labels out of view.
    <div className="absolute inset-0 overflow-hidden bg-ink [container-type:size]">
      <iframe
        ref={frameRef}
        title={`${project.title} (clip)`}
        aria-hidden="true"
        tabIndex={-1}
        allow="autoplay; encrypted-media; picture-in-picture"
        onLoad={kind === "vimeo" ? () => window.setTimeout(() => setPlaying(true), 600) : undefined}
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 h-[max(100cqh,56.25cqw)] w-[max(100cqw,177.78cqh)] -translate-x-1/2 -translate-y-1/2 scale-[1.15] border-0",
          reveal,
        )}
      />
    </div>
  );
}
