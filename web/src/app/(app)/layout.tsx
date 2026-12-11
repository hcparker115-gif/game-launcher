import { Shell } from "@/components/shell";
import { getAnnouncement, getHud } from "@/lib/hud";
import { requireUser } from "@/lib/session";
import { ROLE_LABEL } from "@/lib/staff";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [announcement, { inbox, cont }] = await Promise.all([getAnnouncement(), getHud(user)]);
  return (
    <Shell
      user={{ id: user.id, name: user.name, image: user.image }}
      staffLabel={user.siteRole ? (ROLE_LABEL[user.siteRole] ?? null) : null}
      announcement={announcement}
      inbox={inbox}
      cont={cont}
    >
      {children}
    </Shell>
  );
}
