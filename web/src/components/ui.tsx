import Link from "next/link";
import type { ReactNode } from "react";
import { ArtImage, ArtVideo, Sparks } from "@/components/art";
import { Icon } from "@/components/icons";
import { ART_WITH_VIDEO, resolveCover } from "@/lib/art";
import { artworkSrc, artworkSrcSet, type ArtKind } from "@/lib/artwork-spec";
import { parseJsonList } from "@/lib/domain";

/**
 * The gate seal (ART-v2): two broken silver piers cup a harbor seal swimming up
 * toward a sapphire beacon, with a small chevron wake below. Smooth back, no fin.
 */
export function Crest({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size * (40 / 36)} viewBox="0 0 36 40" aria-hidden="true" style={{ flex: "none", filter: "drop-shadow(0 0 6px #69b6ff40)" }}>
      <defs>
        <linearGradient id="reef-silver" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".48" stopColor="#c9d8e8" />
          <stop offset=".52" stopColor="#8ea4bb" />
          <stop offset="1" stopColor="#dfe9f4" />
        </linearGradient>
      </defs>
      {/* Piers, each broken partway up */}
      <path d="M3 9 9 5v9l-2 2v1l2 2v14l-6 4V9Z" fill="url(#reef-silver)" />
      <path d="M33 9 27 5v9l2 2v1l-2 2v14l6 4V9Z" fill="url(#reef-silver)" />
      {/* Sapphire beacon */}
      <path d="M18 1.5 21.2 5.5 18 9.5 14.8 5.5Z" fill="#8ccaff" />
      {/* Seal: rounded head, smooth back, tucked fore-flippers, paired rear flippers */}
      <ellipse cx="18" cy="14.6" rx="3" ry="2.9" fill="url(#reef-silver)" />
      <path d="M15.2 16.2c-.9 3-.9 7 0 10 .5 1.6 1.4 2.6 2.8 2.6s2.3-1 2.8-2.6c.9-3 .9-7 0-10Z" fill="url(#reef-silver)" />
      <path d="M15.4 20.4 13.2 23.6l2.4-1.2Z M20.6 20.4l2.2 3.2-2.4-1.2Z" fill="#c9d8e8" />
      <path d="M17 28.4 14.6 32.6l3.2-2.2Z M19 28.4l2.4 4.2-3.2-2.2Z" fill="url(#reef-silver)" />
      <circle cx="18.9" cy="14" r=".75" fill="#091323" />
      {/* Wake */}
      <path d="M14.5 35 18 37.6 21.5 35" fill="none" stroke="#8ccaff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ size = 22 }: { size?: number }) {
  return (
    <span className="display inline-flex items-center gap-2.5 whitespace-nowrap uppercase" style={{ fontSize: size, letterSpacing: ".07em" }}>
      <Crest size={Math.round(size * 1.45)} />
      <span className="silver">The Reef</span>
    </span>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="kicker mb-3">{eyebrow}</p>
        <h1 className="page-title silver">{title}</h1>
        {sub ? <p className="mt-3 max-w-2xl text-muted">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}

const SCAN = {
  CLEAN: { cls: "badge-clean", icon: "check", label: "Clean" },
  QUEUED: { cls: "badge-pending", icon: "clock", label: "Pending" },
  SCANNING: { cls: "badge-pending", icon: "clock", label: "Scanning" },
  QUARANTINED: { cls: "badge-quarantined", icon: "stop", label: "Quarantined" },
  ERROR: { cls: "badge-pending", icon: "clock", label: "Needs rescan" },
  NONE: { cls: "", icon: "clock", label: "No build" },
} as const;

export function ScanBadge({ status }: { status: string | null | undefined }) {
  const s = SCAN[(status ?? "NONE") as keyof typeof SCAN] ?? SCAN.NONE;
  return (
    <span className={`pill ${s.cls}`}>
      <Icon name={s.icon} size={13} />
      {s.label}
    </span>
  );
}

export function Avatar({ name, image, size = 32 }: { name?: string | null; image?: string | null; size?: number }) {
  const n = name ?? "?";
  const initials = n.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360;
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} className="shrink-0 rounded-full ring-1 ring-line-control" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden="true"
      className="mono inline-flex shrink-0 items-center justify-center rounded-full text-[11px] font-medium ring-1 ring-line-control"
      style={{ width: size, height: size, background: `hsl(${h} 35% 72%)`, color: "#091323" }}
    >
      {initials}
    </span>
  );
}

/** A member-uploaded, staff-approved image (re-encoded WebP served by /api/artwork). */
export function UserArt({ id, kind, sizes = "100vw", priority = false, className = "art-fill", alt = "" }: {
  id: string; kind: ArtKind; sizes?: string; priority?: boolean; className?: string; alt?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served by our own access-checked route
    <img src={artworkSrc(id, 1280)} srcSet={artworkSrcSet(id, kind)} sizes={sizes} alt={alt} className={className} loading={priority ? "eager" : "lazy"} decoding="async" />
  );
}

/**
 * A game's cover filling its (relative) parent: an approved custom thumbnail,
 * else Reef library art with an optional hover clip, else the default lamp cover.
 */
export function CoverArt({ game, sizes = "(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw", video = "hover", priority = false }: {
  game: { coverUrl: string | null; coverVideoUrl?: string | null; title: string; thumbArtId?: string | null };
  sizes?: string; video?: "hover" | "loop" | "none"; priority?: boolean;
}) {
  // An approved custom thumbnail wins over library art.
  if (game.thumbArtId) return <UserArt id={game.thumbArtId} kind="THUMBNAIL" sizes={sizes} priority={priority} />;
  const c = resolveCover(game.coverUrl, game.coverVideoUrl);
  const clipId = c.video?.match(/\/art\/video\/(.+)-\d+\.mp4$/)?.[1] ?? null;
  return (
    <>
      <ArtImage id={c.artId} sizes={sizes} priority={priority} />
      {clipId && video !== "none" ? <ArtVideo id={clipId} mode={video} /> : null}
    </>
  );
}

type CardGame = {
  slug: string; title: string; tagline?: string; coverUrl: string | null; coverVideoUrl?: string | null; thumbArtId?: string | null; aiTools: string; tags: string;
  featuredAt?: Date | null; owner?: { name: string | null } | null; project?: { name: string } | null;
};

export function GameCard({ game, scan, score, playable, note, phone }: {
  game: CardGame;
  scan?: string | null;
  /** Review summary, e.g. { label: "Very positive", tone: "good", pct: 92, count: 14 }. */
  score?: { label: string; tone: "good" | "mixed" | "bad" | "none"; pct: number; count: number } | null;
  /** The release runs in the browser. */
  playable?: boolean;
  /** A small line under the tagline (e.g. "3.2 h played"). */
  note?: string;
  /** The release is marked Phone ready. */
  phone?: boolean;
}) {
  const team = game.project?.name ?? game.owner?.name ?? "";
  const chips = [...parseJsonList(game.tags).slice(0, 1), ...parseJsonList(game.aiTools).slice(0, 2)];
  return (
    <Link href={`/games/${game.slug}`} data-art-hover className="card group block overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-accent hover:shadow-[0_0_24px_#75bfff22]">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        <CoverArt game={game} />
        <div className="scrim-bottom absolute inset-x-0 bottom-0 h-1/2" />
        <div className="absolute bottom-3 left-3 flex gap-2"><ScanBadge status={scan} />{game.featuredAt ? <span className="pill badge-info"><Icon name="star" size={12} /> Featured</span> : null}{playable ? <span className="pill badge-info"><Icon name="play" size={12} /> Plays in browser</span> : null}{phone ? <span className="pill badge-clean"><Icon name="phone" size={12} /> Phone ready</span> : null}</div>
      </div>
      <div className="p-4">
        <p className="mono truncate text-xs text-muted">{team}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <h3 className="display truncate text-xl">{game.title}</h3>
          <Icon name="arrow" className="shrink-0 text-muted transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-accent" />
        </div>
        {game.tagline ? <p className="mt-1 line-clamp-2 text-sm text-muted">{game.tagline}</p> : null}
        {score?.count ? (
          <p className="mt-2 text-xs">
            <strong className={score.tone === "good" ? "text-success" : score.tone === "mixed" ? "text-warning" : "text-danger"}>{score.label}</strong>
            <span className="mono text-muted"> · {score.count} review{score.count === 1 ? "" : "s"}</span>
          </p>
        ) : null}
        {note ? <p className="mono mt-1 text-xs text-muted">{note}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((c) => <span key={c} className="tag capitalize">{c}</span>)}
        </div>
      </div>
    </Link>
  );
}

/** Empty state. With `art`, it sits on one of the Reef's empty-state paintings. */
export function EmptyState({ title, children, art }: { title: string; children?: ReactNode; art?: "empty-library" | "empty-search" }) {
  if (!art) {
    return (
      <div className="card card-pad text-center">
        <p className="display text-2xl">{title}</p>
        {children ? <div className="mt-2 text-muted">{children}</div> : null}
      </div>
    );
  }
  return (
    <div className="card bracket relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <ArtImage id={art} sizes="(min-width: 1024px) 70vw, 100vw" position="70% 50%" />
        {ART_WITH_VIDEO.has(art) ? <ArtVideo id={art} position="70% 50%" /> : null}
        <div className="scrim absolute inset-0" />
      </div>
      <div className="flex min-h-[260px] max-w-md flex-col justify-center p-8 sm:p-10">
        <p className="display silver text-3xl">{title}</p>
        {children ? <div className="mt-3 text-[var(--on-art)]">{children}</div> : null}
      </div>
    </div>
  );
}

/** A feature banner over art: left copy on a scrim, art on the right. */
export function ArtBanner({ children, art, video, minH = 420, position = "62% 45%", priority = false }: {
  children: ReactNode; art: string; video?: string; minH?: number; position?: string; priority?: boolean;
}) {
  return (
    <section className="card bracket relative overflow-hidden bg-[#080f1a]" style={{ minHeight: minH }}>
      <div className="absolute inset-0 -z-10">
        <ArtImage id={art} sizes="(min-width: 1480px) 1240px, 100vw" position={position} priority={priority} />
        {video ? <ArtVideo id={video} position={position} /> : null}
        <Sparks />
        <div className="scrim absolute inset-0" />
      </div>
      <div className="relative flex h-full flex-col justify-end p-7 text-[var(--on-art)] sm:p-11" style={{ minHeight: minH }}>
        {children}
      </div>
    </section>
  );
}

export function timeAgo(d: Date) {
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return d.toISOString().slice(0, 10);
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1073741824) return `${(n / 1048576).toFixed(0)} MB`;
  return `${(n / 1073741824).toFixed(2)} GB`;
}

export function fmtDate(d: Date) {
  return d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}
