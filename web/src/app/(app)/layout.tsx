import { Shell } from "@/components/shell";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <Shell user={{ name: user.name, image: user.image }} isAdmin={user.isAdmin}>
      {children}
    </Shell>
  );
}
