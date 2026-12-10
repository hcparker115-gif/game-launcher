import { RedeemForm } from "@/components/keys";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Redeem a key" };

export default async function RedeemPage() {
  await requireUser();
  return (
    <>
      <PageHeader eyebrow="Join a team" title="Redeem a key" sub="Someone handed you a key? Paste it to join their game or project." />
      <section className="card card-pad max-w-xl">
        <h2>Enter your key</h2>
        <p className="mt-1 text-sm text-muted">Keys are checked against their owner&apos;s terms (role, uses left, expiry) the moment you redeem.</p>
        <RedeemForm />
      </section>
    </>
  );
}
