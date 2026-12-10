"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, Brand } from "@/components/ui";
import { signOutAction } from "@/app/actions";

const NAV: { group: string; items: { href: string; label: string; icon: IconName }[] }[] = [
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

const CRUMB: Record<string, string> = { store: "Discover", library: "Library", projects: "Projects", upload: "Publish", keys: "Access keys", games: "Discover", redeem: "Redeem a key", admin: "Scan review" };

export function Shell({ user, isAdmin, children }: { user: { name: string | null; image: string | null }; isAdmin: boolean; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const section = path.split("/")[1] ?? "";
  const nav = isAdmin ? [...NAV, { group: "Safety", items: [{ href: "/admin", label: "Scan review", icon: "shield" as IconName }] }] : NAV;

  const rail = (
    <nav aria-label="Main" className="flex h-full flex-col">
      <Link href="/store" className="mx-1.5 mb-7 block"><Brand /></Link>
      <div className="flex-1 space-y-6">
        {nav.map((g) => (
          <div key={g.group}>
            <p className="eyebrow mb-2 px-3">{g.group}</p>
            <ul className="space-y-1">
              {g.items.map((it) => {
                const active = path === it.href || path.startsWith(it.href + "/") || (it.href === "/store" && section === "games");
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-semibold transition-colors ${active ? "bg-surface-2 text-accent" : "text-text hover:bg-surface-2"}`}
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
        <Avatar name={user.name} image={user.image} size={34} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="text-xs text-muted">The Pod member</p>
        </div>
        <form action={signOutAction}>
          <button className="btn btn-sm" title="Sign out" aria-label="Sign out"><Icon name="x" size={14} /></button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-[var(--page-max)]">
      <aside className="sticky top-0 hidden h-dvh w-[var(--rail-width)] shrink-0 border-r border-line bg-surface-1 px-4 py-7 min-[961px]:block max-[1150px]:w-[178px]">
        {rail}
      </aside>
      <div className="min-w-0 flex-1">
        <div className="min-[961px]:hidden border-b border-line bg-surface-1 px-4 py-3">
          <div className="flex items-center justify-between">
            <Link href="/store"><Brand size={22} /></Link>
            <button className="btn btn-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <Icon name="menu" size={16} /> Menu
            </button>
          </div>
          {open ? <div className="mt-4 pb-2">{rail}</div> : null}
        </div>
        <header className="flex h-[65px] items-center justify-between border-b border-line px-4 sm:px-8 lg:px-12">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Icon name="pod" size={16} /> The Pod <span aria-hidden="true">/</span>
            <span className="font-semibold text-text">{CRUMB[section] ?? "Home"}</span>
          </p>
          <div className="flex items-center gap-4">
            <span className="mono hidden items-center gap-1.5 text-xs text-muted sm:flex"><Icon name="lock" size={14} /> Members only</span>
            <ThemeToggle />
          </div>
        </header>
        <main className="px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

function ThemeToggle() {
  return (
    <button
      className="btn btn-sm border-transparent"
      aria-label="Toggle light or dark theme"
      onClick={() => {
        const root = document.documentElement;
        const next = root.dataset.theme === "light" ? "dark" : "light";
        root.dataset.theme = next;
        document.cookie = `theme=${next};path=/;max-age=31536000;samesite=lax`;
      }}
    >
      <Icon name="moon" />
    </button>
  );
}
