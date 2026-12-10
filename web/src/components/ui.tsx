import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { parseJsonList } from "@/lib/domain";

/** GPT's tilted capsule mark with three cuts. */
export function Brand({ size = 27 }: { size?: number }) {
  return (
    <span className="display inline-flex items-center gap-2.5 uppercase whitespace-nowrap" style={{ fontSize: size, letterSpacing: "-.035em" }}>
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center gap-[3px] rounded-full bg-accent"
        style={{ width: 37, height: 23, transform: "rotate(-26deg)", flex: "none" }}
      >
        {[0, 1, 2].map((i) => (
          <i key={i} className="block bg-on-accent" style={{ height: 11, width: 4, transform: "skew(-13deg)", borderRadius: 2 }} />
        ))}
      </span>
      The Reef
    </span>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow mb-3 flex items-center gap-2">
          <span className="inline-block size-2 rounded-full bg-accent" />
          {eyebrow}
        </p>
        <h1 className="page-title">{title}</h1>
        {sub ? <p className="mt-3 text-muted">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}

const SCAN = {
  CLEAN: { cls: "badge-clean", icon: "shield", label: "Clean" },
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
  // Stable pastel from the name.
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360;
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} className="rounded-full" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden="true"
      className="mono inline-flex shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
      style={{ width: size, height: size, background: `hsl(${h} 45% 78%)`, color: "#1a1f17" }}
    >
      {initials}
    </span>
  );
}

/** Cover art: uploaded image, or a generated gradient so every game has a face. */
export function coverStyle(game: { coverUrl: string | null; title: string }) {
  if (game.coverUrl) return { backgroundImage: `url(${JSON.stringify(game.coverUrl)})` };
  let h = 0;
  for (const c of game.title) h = (h * 31 + c.charCodeAt(0)) % 360;
  return {
    backgroundImage: `radial-gradient(circle at 75% 35%, hsl(${(h + 40) % 360} 85% 62%) 0 14%, transparent 15%), linear-gradient(160deg, hsl(${h} 60% 28%), hsl(${(h + 300) % 360} 55% 12%))`,
  };
}

type CardGame = {
  slug: string; title: string; coverUrl: string | null; aiTools: string; tags: string;
  owner?: { name: string | null } | null; project?: { name: string } | null;
};

export function GameCard({ game, scan }: { game: CardGame; scan?: string | null }) {
  const team = game.project?.name ?? game.owner?.name ?? "";
  const chips = [...parseJsonList(game.tags).slice(0, 1), ...parseJsonList(game.aiTools).slice(0, 2)];
  return (
    <Link href={`/games/${game.slug}`} className="card group block overflow-hidden transition-colors hover:border-line-control">
      <div className="cover relative aspect-[16/9]" style={coverStyle(game)}>
        <div className="absolute bottom-3 left-3"><ScanBadge status={scan} /></div>
      </div>
      <div className="p-4">
        <p className="mono text-xs text-muted">{team}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <h3 className="display text-2xl">{game.title}</h3>
          <Icon name="external" className="text-muted transition-colors group-hover:text-accent" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((c) => (
            <span key={c} className="tag capitalize">{c}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card card-pad text-center">
      <p className="display text-2xl">{title}</p>
      {children ? <div className="mt-2 text-muted">{children}</div> : null}
    </div>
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
