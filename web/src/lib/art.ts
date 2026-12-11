// The Reef's own artwork (16:9, 4K masters in public/art/master). Pure data.

export type ArtPiece = { id: string; label: string; video?: string };

/** Covers a game team or staff can pick. `video` loops over the card on hover. */
export const COVER_LIBRARY: ArtPiece[] = [
  { id: "card-glasswake", label: "Glasswake: survey sub in an ice canyon", video: "card-glasswake" },
  { id: "card-cinder-relay", label: "Cinder Relay: salvage walker in a storm", video: "card-cinder-relay" },
  { id: "card-last-lantern", label: "Last Lantern: wolf warden at the gate", video: "card-last-lantern" },
  { id: "default-game-cover", label: "Sapphire lamp on the quay", video: "default-game-cover" },
  { id: "hero-last-lantern", label: "The drowned citadel gate" },
  { id: "card-lantern-dive", label: "Lantern Dive: Pip in the trench" },
  { id: "card-tidepool-merge", label: "Tidepool Merge: the tide board" },
  { id: "card-reef-wardens", label: "Reef Wardens: coral at the Heart" },
];

export const DEFAULT_COVER = "default-game-cover";

/** Page art (not covers) that also has a looping clip. */
export const ART_WITH_VIDEO = new Set(["hero-last-lantern", "empty-library", "empty-search", "scan-clean-backdrop", "quarantine-backdrop", "key-redeemed-backdrop"]);

/** Responsive still: `/art/<id>-<w>.webp`, w ∈ 640 | 1280 | 1920 | 3840. */
export const artSrc = (id: string, w: 640 | 1280 | 1920 | 3840 = 1280) => `/art/${id}-${w}.webp`;
export const artSrcSet = (id: string) => [640, 1280, 1920, 3840].map((w) => `/art/${id}-${w}.webp ${w}w`).join(", ");

/** Looping clips: `/art/video/<id>-{1920,3840}.mp4` + `<id>-poster.jpg`. */
export const videoSrc = (id: string, w: 1920 | 3840 = 1920) => `/art/video/${id}-${w}.mp4`;
export const posterSrc = (id: string) => `/art/video/${id}-poster.jpg`;

/**
 * Resolve a stored cover value ("art:<id>" from the library). Anything else,
 * including old member-supplied https URLs, falls back to the default cover:
 * the browser never loads images from hosts we don't control.
 */
export function resolveCover(coverUrl: string | null | undefined, coverVideoUrl?: string | null) {
  const localVideo = coverVideoUrl && /^\/art\/video\/[a-z0-9-]+-\d+\.mp4$/.test(coverVideoUrl) ? coverVideoUrl : null;
  const id = coverUrl?.startsWith("art:") ? coverUrl.slice(4) : DEFAULT_COVER;
  const piece = COVER_LIBRARY.find((p) => p.id === id) ?? COVER_LIBRARY.find((p) => p.id === DEFAULT_COVER);
  return { artId: piece?.id ?? DEFAULT_COVER, video: localVideo ?? (piece?.video ? videoSrc(piece.video) : null) };
}
