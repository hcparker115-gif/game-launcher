// Minimal stroke icon set (24px grid, currentColor).
import type { SVGProps } from "react";

const paths = {
  compass: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z",
  library: "M4 4v16M8 4v16M12 5l4 15M17 4l3 16",
  folder: "M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z",
  upload: "M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15",
  key: "M14.5 3.5a6 6 0 1 1-3.8 10.6L4 20.8V17h3v-3h2.2l1.2-1.2A6 6 0 0 1 14.5 3.5Zm2 3.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
  shield: "M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Zm-3.2 9.2 2.2 2.2 4.4-4.6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4.5V12l3 2",
  stop: "M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3L8.3 3ZM12 7.5v5.5m0 3v.01",
  play: "M7 4.5v15l12.5-7.5L7 4.5Z",
  download: "M12 4v12m0 0-4.5-4.5M12 16l4.5-4.5M4 20h16",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17m10-10 1.4-1.4",
  lock: "M6 10.5h12v10H6v-10Zm2.5 0V7.5a3.5 3.5 0 0 1 7 0v3",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM20 20l-4.8-4.8",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6 6 18",
  copy: "M8 8h11v12H8V8Zm-3 8V4h11",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6m1.5-9a3 3 0 1 0-1-5.8M21 20c0-2.6-1.6-4.8-4-5.6",
  message: "M4 5h16v11H9l-5 4V5Z",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  external: "M8 16 17 7m0 0H9m8 0v8",
  check: "m5 12.5 4.5 4.5L19 7.5",
  git: "M6 4v10m0 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm12-6a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm0 0c0 5-6 4-12 6",
  pod: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  spark: "M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6",
  pause: "M8 5v14M16 5v14",
  star: "m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z",
  megaphone: "M4 10v4h3l7 4V6l-7 4H4Zm13-1.5a4 4 0 0 1 0 7",
  ban: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.6 5.6l12.8 12.8",
  eyeOff: "M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.4.7-1.4 2-2.8 3.3M6.4 7.6C4.6 8.9 3.2 10.8 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 0 0 4.2 4.2",
  image: "M4 5h16v14H4V5Zm0 11 4.5-4.5 4 4 2.5-2.5L20 18M15.5 9.5a1 1 0 1 0 0 .01",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2Zm4 5h4",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  chev: "m6 9 6 6 6-6",
  back: "M15 18l-6-6 6-6",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  cloud: "M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 18H7Zm2.5-4.5 2 2 3.5-3.5",
  more: "M4 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0ZM10.6 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0ZM17.2 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0Z",
  restart: "M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 20c.9-3.8 3.8-6 7.5-6s6.6 2.2 7.5 6",
  note: "M5 3h10l4 4v14H5V3ZM15 3v4h4M8 12h8M8 16h5",
  phone: "M7 2h10v20H7V2ZM11 18h2",
  pad: "M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4ZM7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01",
  keyboard: "M2 6h20v12H2V6ZM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10",
  tv: "M3 5h18v12H3V5ZM8 21h8",
  chip: "M7 7h10v10H7V7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2V5ZM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4",
  access: "M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5 9l7 1 7-1M12 10v5l-3 6M12 15l3 6",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={paths[name]} />
    </svg>
  );
}

export function DiscordGlyph({ size = 20 }: { size?: number }) {
  // Generic controller/chat glyph rather than Discord's trademarked logo.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 6.5c1.6-.7 3.2-1 5-1s3.4.3 5 1c1.8 2.6 2.7 5.5 2.5 8.8-1.5 1.1-3 1.8-4.6 2.2l-1-1.6c.6-.2 1.2-.5 1.7-.8l-.4-.3a10 10 0 0 1-6.4 0l-.4.3c.5.3 1.1.6 1.7.8l-1 1.6c-1.6-.4-3.1-1.1-4.6-2.2C4.3 12 5.2 9.1 7 6.5Zm2.8 5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm4.4 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z" />
    </svg>
  );
}
