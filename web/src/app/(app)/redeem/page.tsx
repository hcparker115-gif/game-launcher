import { ArtImage, ArtVideo } from "@/components/art";
import { RedeemForm } from "@/components/keys";
import { PageHeader } from "@/components/ui";
import { ART_WITH_VIDEO } from "@/lib/art";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Redeem a key" };

export default async function RedeemPage() {
  await requireUser();
  return (
    <>
      <PageHeader eyebrow="Join a team" title="Redeem a key" sub="Someone handed you a key? Paste it to join their game or project." />
      <section className="card bracket relative max-w-4xl overflow-hidden">
        {/* The brass tester key sits on the right; the form keeps a solid plate on the left. */}
        <div className="absolute inset-0 -z-10 hidden md:block" aria-hidden="true">
          <ArtImage id="key-redeemed-backdrop" sizes="900px" position="85% 35%" />
          {ART_WITH_VIDEO.has("key-redeemed-backdrop") ? <ArtVideo id="key-redeemed-backdrop" position="85% 35%" /> : null}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--surface-1)_0%,var(--surface-1)_44%,rgb(16_25_37/.4)_70%,rgb(16_25_37/0)_100%)]" />
        </div>
        <div className="card-pad max-w-md">
          <h2>Enter your key</h2>
          <p className="mt-1 text-sm text-muted">Keys are checked against their owner&apos;s terms (role, uses left, expiry) the moment you redeem.</p>
          <RedeemForm />
        </div>
      </section>
    </>
  );
}
