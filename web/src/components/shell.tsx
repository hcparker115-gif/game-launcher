"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PauseArtToggle } from "@/components/art";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, Brand } from "@/components/ui";
import { signOutAction } from "@/app/actions";

type NavItem = { href: string; label: string; icon: IconName; exact?: boolean };

const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Play", items: [{ href: "/store", label: "Discover", icon: "compass" }, { href: "/library", label: "Library", icon: "library" }] },
  {
    group: "Workshop",
    items: [
      { href: "/projects", label: "Projects", icon: "folder" },
      { href: "/upload", label: "Publish", icon: "upload" },
      { href: "/keys", label: "Access keys", icon: "key" },
    ],
  },
];

const STAFF_NAV: NavItem[] = [
  { href: "/admin", label: "Review desk", icon: "shield", exact: true },
  { href: "/admin/games", label: "Games", icon: "star" },
  { href: "/admin/members", label: "Members", icon: "users" },
  { href: "/admin/log", label: "Site log", icon: "clock" },
];

const CRUMB: Record<string, string> = { store: "Discover", library: "Library", projects: "Projects", upload: "Publish", keys: "Access keys", games: "Discover", redeem: "Redeem a key", admin: "Staff" };

export type Announcement = { text: string; tone: "info" | "alert" } | null;

export function Shell({ user, staffLabel, announcement, children }: {
  user: { id: string; name: string | null; image: string | null };
  /** "Owner" | "Admin" | "Mod" | null */
  staffLabel: string | null;
  announcement: Announcement;
  children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const section = path.split("/")[1] ?? "";
  const nav = staffLabel ? [...NAV, { group: "Staff", items: STAFF_NAV }] : NAV;

  const rail = (
    <nav aria-label="Main" className="flex h-full flex-col">
      <Link href="/store" className="mx-1.5 mb-8 block"><Brand /></Link>
      <div className="flex-1 space-y-7 overflow-y-auto">
        {nav.map((g) => (
          <div key={g.group}>
            <p className="eyebrow mb-2 px-3">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = path === it.href || (!it.exact && path.startsWith(it.href + "/")) || (it.href === "/store" && section === "games");
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={`relative flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm font-semibold transition-colors ${
                        active ? "bg-gradient-to-r from-[#162c43] to-transparent text-text before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-accent" : "text-muted hover:text-accent"
                      }`}
                    >
                      <Icon name={it.icon} />
                      {it.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3 border-t border-line px-1 pt-5">
        <Avatar name={user.name} image={user.image} size={36} />
        <div className="min-w-0 flex-1">
          <Link href={`/members/${user.id}`} className="block truncate text-sm font-semibold hover:text-accent" title="Your profile">{user.name}</Link>
          <p className={`mono text-xs ${staffLabel ? "text-ember" : "text-muted"}`}>{staffLabel ? `Reef ${staffLabel.toLowerCase()}` : "Pod member"}</p>
        </div>
        <form action={signOutAction}>
          <button className="btn btn-sm btn-ghost size-9 p-0" title="Sign out" aria-label="Sign out"><Icon name="x" size={14} /></button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-[var(--page-max)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface-1 focus:px-3 focus:py-2">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh w-[var(--rail-width)] shrink-0 border-r border-line bg-[#0b121d] px-4 py-7 min-[961px]:block max-[1150px]:w-[196px]">
        {rail}
      </aside>
      <div className="min-w-0 flex-1">
        <div className="border-b border-line bg-[#0b121d] px-4 py-3 min-[961px]:hidden">
          <div className="flex items-center justify-between">
            <Link href="/store"><Brand size={18} /></Link>
            <button className="btn btn-sm" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
              <Icon name={open ? "x" : "menu"} size={16} /> Menu
            </button>
          </div>
          {open ? <div id="mobile-nav" className="mt-4 pb-2">{rail}</div> : null}
        </div>
        {announcement ? (
          <div role="status" className={`flex items-start gap-3 border-b px-4 py-2.5 text-sm sm:px-8 lg:px-12 ${announcement.tone === "alert" ? "border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-danger-bg text-danger" : "border-line bg-info-bg text-info"}`}>
            <Icon name="megaphone" size={16} className="mt-0.5 shrink-0" />
            <p className="min-w-0">{announcement.text}</p>
          </div>
        ) : null}
        <header className="flex h-16 items-center justify-between gap-3 border-b border-line px-4 sm:px-8 lg:px-12">
          <p className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <Icon name="pod" size={16} /> The Pod <span aria-hidden="true">/</span>
            <span className="truncate font-semibold text-text">{CRUMB[section] ?? "Home"}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="mono hidden items-center gap-1.5 text-xs text-muted sm:flex"><Icon name="lock" size={14} /> Members only</span>
            <PauseArtToggle />
          </div>
        </header>
        <main id="main" className="arrival px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
