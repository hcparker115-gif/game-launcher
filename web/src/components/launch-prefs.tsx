"use client";
// Launch options a build says it honours (Start muted, Reduced motion, Big text).
// Kept per member and game in this browser; the player passes them to the game
// in the URL hash as reef-prefs={"mute":true,...}.
import { useEffect, useState } from "react";
import { SUPPORTS, type Support } from "@/lib/addons";

export const prefsKey = (userId: string, slug: string) => `reef-prefs:${userId}:${slug}`;

export function readPrefs(userId: string, slug: string): Partial<Record<Support, boolean>> {
  try {
    const v = JSON.parse(localStorage.getItem(prefsKey(userId, slug)) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function LaunchPrefs({ userId, slug, supports }: { userId: string; slug: string; supports: Support[] }) {
  const [prefs, setPrefs] = useState<Partial<Record<Support, boolean>>>({});
  useEffect(() => {
    const saved = readPrefs(userId, slug);
    // Reduced motion follows the device setting until the member chooses.
    if (saved.motion === undefined && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) saved.motion = true;
    // Browser storage only exists after hydration, so this load has to happen here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(saved);
  }, [userId, slug]);
  const toggle = (id: Support) => {
    const next = { ...prefs, [id]: !prefs[id] };
    setPrefs(next);
    try { localStorage.setItem(prefsKey(userId, slug), JSON.stringify(next)); } catch { /* storage blocked */ }
  };
  const list = SUPPORTS.filter((o) => supports.includes(o.id));
  if (!list.length) return null;
  return (
    <div className="mt-5">
      <p className="eyebrow mb-1">Start with</p>
      {list.map((o) => (
        <button key={o.id} type="button" role="switch" aria-checked={!!prefs[o.id]} onClick={() => toggle(o.id)} className="flex w-full items-center gap-3 border-t border-line py-2.5 text-left first-of-type:border-t-0">
          <span className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors ${prefs[o.id] ? "bg-accent" : "bg-surface-3"}`}>
            <span className={`absolute top-[3px] h-4 w-4 rounded-full transition-[left] ${prefs[o.id] ? "left-[19px] bg-[#071423]" : "left-[3px] bg-muted"}`} />
          </span>
          <span><span className="block text-sm font-semibold">{o.label}</span><span className="block text-xs text-muted">{o.hint}</span></span>
        </button>
      ))}
    </div>
  );
}
