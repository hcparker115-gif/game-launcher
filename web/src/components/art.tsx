"use client";
// Reef artwork: responsive 4K stills, looping/hover clips, ember sparks and the
// "Pause art" control. Motion stops for prefers-reduced-motion and Pause art.
import { useEffect, useRef, useState } from "react";
import { artSrc, artSrcSet, posterSrc, videoSrc } from "@/lib/art";
import { Icon } from "@/components/icons";

const ART_EVENT = "reef:art";

function motionAllowed() {
  if (typeof window === "undefined") return false;
  if (document.documentElement.hasAttribute("data-paused")) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A library still with WebP sizes 640–3840 (16:9). Decorative by default. */
export function ArtImage({ id, alt = "", sizes = "100vw", className = "art-fill", priority = false, position }: {
  id: string; alt?: string; sizes?: string; className?: string; priority?: boolean; position?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP set, served as-is
    <img
      src={artSrc(id, 1920)}
      srcSet={artSrcSet(id)}
      sizes={sizes}
      alt={alt}
      className={className}
      style={position ? { objectPosition: position } : undefined}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}

/**
 * A looping clip over its poster still.
 * mode "loop": plays while on screen. mode "hover": plays while the nearest
 * [data-art-hover] ancestor is hovered or focused, then rewinds.
 */
export function ArtVideo({ id, mode = "loop", className = "art-fill", position }: {
  id: string; mode?: "loop" | "hover"; className?: string; position?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let visible = false;
    let hovered = false;
    const sync = () => {
      const want = motionAllowed() && visible && (mode === "loop" || hovered);
      if (want) v.play().catch(() => {});
      else {
        v.pause();
        if (mode === "hover" && !hovered) v.currentTime = 0;
      }
    };
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; sync(); }, { threshold: 0.15 });
    io.observe(v);
    const host = mode === "hover" ? (v.closest("[data-art-hover]") as HTMLElement | null) : null;
    const on = () => { hovered = true; sync(); };
    const off = () => { hovered = false; sync(); };
    host?.addEventListener("pointerenter", on);
    host?.addEventListener("pointerleave", off);
    host?.addEventListener("focusin", on);
    host?.addEventListener("focusout", off);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", sync);
    window.addEventListener(ART_EVENT, sync);
    return () => {
      io.disconnect();
      host?.removeEventListener("pointerenter", on);
      host?.removeEventListener("pointerleave", off);
      host?.removeEventListener("focusin", on);
      host?.removeEventListener("focusout", off);
      mq.removeEventListener("change", sync);
      window.removeEventListener(ART_EVENT, sync);
    };
  }, [mode]);

  return (
    <video
      ref={ref}
      className={`${className} ${mode === "hover" ? "opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100" : ""}`}
      style={position ? { objectPosition: position } : undefined}
      poster={posterSrc(id)}
      muted
      loop
      playsInline
      preload={mode === "loop" ? "metadata" : "none"}
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    >
      <source src={videoSrc(id, 3840)} type="video/mp4" media="(min-width: 2200px)" />
      <source src={videoSrc(id, 1920)} type="video/mp4" />
    </video>
  );
}

/** Eight furnace cinders drifting inside a piece of art (decorative). */
export function Sparks() {
  const pts = [[12, 78, 0], [24, 64, 2], [38, 82, 4], [57, 70, 1], [66, 58, 3], [74, 84, 5], [86, 66, 2.5], [93, 76, 4.5]];
  return (
    <div className="sparks" aria-hidden="true">
      {pts.map(([x, y, d]) => <i key={`${x}-${y}`} style={{ ["--x" as string]: `${x}%`, ["--y" as string]: `${y}%`, ["--d" as string]: `-${d}s` }} />)}
    </div>
  );
}

/** Freezes every decorative animation and clip; remembered for a year. */
export function PauseArtToggle() {
  const [paused, setPaused] = useState<boolean | null>(null);
  useEffect(() => {
    // Read the server-rendered state after mount (avoids a hydration mismatch).
    const t = setTimeout(() => setPaused(document.documentElement.hasAttribute("data-paused")), 0);
    return () => clearTimeout(t);
  }, []);
  const toggle = () => {
    const next = !document.documentElement.hasAttribute("data-paused");
    if (next) document.documentElement.setAttribute("data-paused", "");
    else document.documentElement.removeAttribute("data-paused");
    document.cookie = `art=${next ? "paused" : "on"};path=/;max-age=31536000;samesite=lax`;
    setPaused(next);
    window.dispatchEvent(new Event(ART_EVENT));
  };
  return (
    <button className="btn btn-sm btn-ghost" aria-pressed={!!paused} onClick={toggle}>
      <Icon name={paused ? "play" : "pause"} size={14} /> {paused ? "Art paused" : "Pause art"}
    </button>
  );
}
