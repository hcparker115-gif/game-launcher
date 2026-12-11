// Bridge between a Reef Original and The Reef when the game runs inside
// The Reef's browser-play frame. Messages are plain data; the game never
// receives commands from the page beyond "pause".
//
// Game -> Reef:  { reef: 1, type: "ready" | "score" | "feedback" | "error", ... }
// Reef -> Game:  { reef: 1, type: "pause" }

export type ReefMessage =
  | { type: "ready"; game: string; version: string }
  | { type: "score"; game: string; mode: string; value: number; label: string }
  | { type: "feedback"; game: string; context: Record<string, string | number> }
  | { type: "error"; game: string; message: string }
  | { type: "achievement"; game: string; id: string };

const embedded = window.parent !== window;

/** Origins allowed to host us. Anything else gets nothing. */
const HOSTS = [/^https:\/\/(www\.)?thereef\.games$/, /^http:\/\/localhost:\d+$/];

function hostOrigin(): string | null {
  if (!embedded) return null;
  try {
    const o = new URL(document.referrer).origin;
    return HOSTS.some((re) => re.test(o)) ? o : null;
  } catch {
    return null;
  }
}

const unlocked = new Set<string>();

export const reef = {
  embedded,
  /** True when a Reef page is hosting us and can take feedback. */
  get connected() {
    return hostOrigin() !== null;
  },
  send(msg: ReefMessage) {
    const o = hostOrigin();
    if (o) window.parent.postMessage({ reef: 1, ...msg }, o);
  },
  /** Unlock an achievement declared in public/reef.json (once per page load; The Reef dedupes too). */
  achieve(game: string, id: string) {
    if (unlocked.has(id)) return;
    unlocked.add(id);
    reef.send({ type: "achievement", game, id });
  },
  onPause(fn: () => void) {
    window.addEventListener("message", (e) => {
      if (e.origin !== hostOrigin()) return;
      const d = e.data as { reef?: number; type?: string } | null;
      if (d?.reef === 1 && d.type === "pause") fn();
    });
  },
  /** Report uncaught errors to the host (they show up in the maker's bug list). */
  captureErrors(game: string) {
    window.addEventListener("error", (e) => reef.send({ type: "error", game, message: String(e.message).slice(0, 300) }));
    window.addEventListener("unhandledrejection", (e) => reef.send({ type: "error", game, message: String(e.reason).slice(0, 300) }));
  },
};
