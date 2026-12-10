import { Shell, type Announcement } from "@/components/shell";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ROLE_LABEL } from "@/lib/staff";

export const dynamic = "force-dynamic";

async function announcement(): Promise<Announcement> {
  const row = await db.siteSetting.findUnique({ where: { key: "announcement" } });
  if (!row) return null;
  try {
    const v = JSON.parse(row.value) as { text?: unknown; tone?: unknown };
    return typeof v.text === "string" && v.text ? { text: v.text, tone: v.tone === "alert" ? "alert" : "info" } : null;
  } catch {
    return null;
  }
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <Shell
      user={{ id: user.id, name: user.name, image: user.image }}
      staffLabel={user.siteRole ? (ROLE_LABEL[user.siteRole] ?? null) : null}
      announcement={await announcement()}
    >
      {children}
    </Shell>
  );
}
