// Launcher add-ons (Dec 2026): First Move, launch options, works-on badges and
// accessibility tags. Pure data and parsers, safe to import from client components.

export const ACCESS_TAGS = [
  { id: "no-flashing", label: "No fast flashing", hint: "Nothing flashes more than 3 times a second." },
  { id: "colour-safe", label: "Colour-blind friendly", hint: "Nothing important is told by colour alone." },
  { id: "no-audio-needed", label: "No sound needed", hint: "Playable muted; important sounds have a visual cue." },
  { id: "remap", label: "Remappable keys", hint: "Controls can be changed in the game." },
  { id: "one-hand", label: "Playable with one hand", hint: "Every action works from one hand or one pointer." },
  { id: "no-timer", label: "No time pressure", hint: "No timed inputs, or a mode without them." },
  { id: "text-size", label: "Adjustable text size", hint: "Text can be made bigger in the game." },
] as const;
export type AccessTag = (typeof ACCESS_TAGS)[number]["id"];

export const DEVICES = [
  { id: "phone", label: "Phone", icon: "phone" },
  { id: "controller", label: "Controller", icon: "pad" },
  { id: "keyboard", label: "Keyboard & mouse", icon: "keyboard" },
  { id: "tv", label: "Couch / TV", icon: "tv" },
  { id: "lowend", label: "Low-end PC", icon: "chip" },
] as const;
export type Device = (typeof DEVICES)[number]["id"];
export type DeviceLevel = "ready" | "playable" | "no";
export const DEVICE_LEVELS: Record<DeviceLevel, string> = { ready: "Ready", playable: "Playable", no: "Not supported" };

export const SUPPORTS = [
  { id: "mute", label: "Start muted", hint: "Good when you're in Discord voice" },
  { id: "motion", label: "Reduced motion", hint: "Fewer shakes, flashes and parallax" },
  { id: "bigtext", label: "Big text", hint: "Larger text in the game" },
] as const;
export type Support = (typeof SUPPORTS)[number]["id"];

export type FirstMove = { goal: string; controls: [string, string][]; unit: string; min: number | null; max: number | null };

function json(raw: string | null | undefined): unknown {
  try { return JSON.parse(raw || "null"); } catch { return null; }
}

const ids = <T extends readonly { id: string }[]>(list: T) => new Set(list.map((x) => x.id));
const ACCESS_IDS = ids(ACCESS_TAGS);
const DEVICE_IDS = ids(DEVICES);
const SUPPORT_IDS = ids(SUPPORTS);

export function parseAccess(raw: string | null | undefined): AccessTag[] {
  const v = json(raw);
  return Array.isArray(v) ? (v.filter((x) => ACCESS_IDS.has(x)) as AccessTag[]) : [];
}

export function parseSupports(raw: string | null | undefined): Support[] {
  const v = json(raw);
  return Array.isArray(v) ? (v.filter((x) => SUPPORT_IDS.has(x)) as Support[]) : [];
}

export function parseDevices(raw: string | null | undefined): Partial<Record<Device, DeviceLevel>> {
  const v = json(raw);
  const out: Partial<Record<Device, DeviceLevel>> = {};
  if (v && typeof v === "object") {
    for (const [k, l] of Object.entries(v)) if (DEVICE_IDS.has(k) && (l === "ready" || l === "playable" || l === "no")) out[k as Device] = l;
  }
  return out;
}

export function parseFirstMove(raw: string | null | undefined): FirstMove | null {
  const v = json(raw) as Partial<FirstMove> | null;
  if (!v || typeof v !== "object") return null;
  const controls = Array.isArray(v.controls)
    ? v.controls.filter((c): c is [string, string] => Array.isArray(c) && typeof c[0] === "string" && typeof c[1] === "string" && !!c[0].trim() && !!c[1].trim()).slice(0, 3)
    : [];
  const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : null);
  const fm = { goal: typeof v.goal === "string" ? v.goal : "", controls, unit: typeof v.unit === "string" ? v.unit : "", min: num(v.min), max: num(v.max) };
  return fm.goal || fm.controls.length || fm.min ? fm : null;
}

/** "One dive · about 3–5 min", or null when the team gave no estimate. */
export function roundTime(fm: FirstMove | null) {
  if (!fm?.min) return null;
  const range = fm.max && fm.max > fm.min ? `${fm.min}–${fm.max}` : `${fm.min}`;
  return `${fm.unit ? `One ${fm.unit} · ` : ""}about ${range} min`;
}

/** Badge text for a device from the team's level and players' votes ("9 of 10 players OK"). */
export function deviceSummary(level: DeviceLevel | undefined, votes: { yes: number; no: number } | undefined) {
  const total = (votes?.yes ?? 0) + (votes?.no ?? 0);
  return { level: level ?? null, votes: total ? `${votes!.yes} of ${total} player${total === 1 ? "" : "s"} OK` : null };
}
