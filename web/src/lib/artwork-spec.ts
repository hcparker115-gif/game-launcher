// Custom artwork rules. Pure data, safe to import from client components.

export const ART_KINDS = ["THUMBNAIL", "BANNER", "SIDEBAR", "AVATAR", "STILL_1", "STILL_2", "STILL_3"] as const;
export const STILL_KINDS = ["STILL_1", "STILL_2", "STILL_3"] as const;
export type ArtKind = (typeof ART_KINDS)[number];

export type ArtSpec = {
  label: string;
  /** Shown to uploaders. */
  hint: string;
  /** Output aspect ratio (width / height). */
  aspect: number;
  aspectLabel: string;
  /** Smallest acceptable upload (after cropping to the aspect). */
  minW: number;
  /** Widths we store, largest first is the cap. */
  widths: number[];
};

export const ART_SPECS: Record<ArtKind, ArtSpec> = {
  THUMBNAIL: {
    label: "Thumbnail",
    hint: "The picture on your game's card in Discover and the Library.",
    aspect: 16 / 9, aspectLabel: "16:9", minW: 640, widths: [640, 1280, 1920],
  },
  BANNER: {
    label: "Banner",
    hint: "The big art across the top of the page.",
    aspect: 16 / 9, aspectLabel: "16:9", minW: 1280, widths: [1280, 1920, 3840],
  },
  SIDEBAR: {
    label: "Side banner",
    hint: "A tall poster down the side of the page.",
    aspect: 2 / 3, aspectLabel: "2:3", minW: 400, widths: [400, 800, 1200],
  },
  AVATAR: {
    label: "Profile picture",
    hint: "Your round picture next to your name everywhere on the Reef. Until one is approved, your Discord avatar shows.",
    aspect: 1, aspectLabel: "1:1", minW: 256, widths: [128, 256, 512],
  },
  STILL_1: {
    label: "Gameplay still 1",
    hint: "A real frame from the game (not cover art), so players see the board, text and controls. Add a caption after upload.",
    aspect: 16 / 9, aspectLabel: "16:9", minW: 1280, widths: [640, 1280, 1920],
  },
  STILL_2: {
    label: "Gameplay still 2",
    hint: "A real frame from the game (not cover art), so players see the board, text and controls. Add a caption after upload.",
    aspect: 16 / 9, aspectLabel: "16:9", minW: 1280, widths: [640, 1280, 1920],
  },
  STILL_3: {
    label: "Gameplay still 3",
    hint: "A real frame from the game (not cover art), so players see the board, text and controls. Add a caption after upload.",
    aspect: 16 / 9, aspectLabel: "16:9", minW: 1280, widths: [640, 1280, 1920],
  },
};

/** A crop in the upload's own pixels (after EXIF rotation). */
export type CropRect = { left: number; top: number; width: number; height: number };

/** Largest crop of the slot's shape that fits the image, centred. */
export function centeredCrop(kind: ArtKind, imgW: number, imgH: number): CropRect {
  const { aspect } = ART_SPECS[kind];
  const width = Math.min(imgW, Math.floor(imgH * aspect));
  const height = Math.min(imgH, Math.round(width / aspect));
  return { left: Math.floor((imgW - width) / 2), top: Math.floor((imgH - height) / 2), width, height };
}

export const cropParam = (c: CropRect) => [c.left, c.top, c.width, c.height].map((n) => Math.round(n)).join(",");

/** Which kinds each target can have. Profiles get a picture instead of a card thumbnail. */
export const KINDS_FOR = { game: ["THUMBNAIL", "BANNER", "SIDEBAR", "STILL_1", "STILL_2", "STILL_3"], profile: ["AVATAR", "BANNER", "SIDEBAR"] } as const satisfies Record<string, readonly ArtKind[]>;

export const MAX_ART_MB = 15;

export const minHeight = (k: ArtKind) => Math.round(ART_SPECS[k].minW / ART_SPECS[k].aspect);

/** URL for a stored artwork at (up to) a width. The route picks the nearest stored size. */
export const artworkSrc = (id: string, w: number) => `/api/artwork/${id}?w=${w}`;
export const artworkSrcSet = (id: string, kind: ArtKind) => ART_SPECS[kind].widths.map((w) => `${artworkSrc(id, w)} ${w}w`).join(", ");
