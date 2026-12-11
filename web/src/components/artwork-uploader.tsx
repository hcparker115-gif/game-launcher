"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { CropEditor, CropPreview } from "@/components/crop-editor";
import { removeArt } from "@/app/art-actions";
import { ART_SPECS, artworkSrc, cropParam, MAX_ART_MB, minHeight, type ArtKind, type CropRect } from "@/lib/artwork-spec";

export type SlotState = {
  kind: ArtKind;
  current: { id: string; caption?: string } | null;
  pending: { id: string; at: string } | null;
  rejected: { note: string; at: string } | null;
};

/**
 * One artwork slot (thumbnail, banner, side banner or profile picture). Shows
 * what's live, what's waiting for staff, and the member's own framing of a new
 * pick (from the crop editor) before it's sent.
 */
export function ArtworkUploader({ slot, target, autoApprove }: { slot: SlotState; target: string; autoApprove: boolean }) {
  const spec = ART_SPECS[slot.kind];
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f: File | undefined) {
    setError(null);
    setDone(null);
    if (!f) return;
    if (!f.type.startsWith("image/") || f.type === "image/svg+xml") return setError("Pick a PNG, JPG, WebP, GIF or AVIF image.");
    if (f.size > MAX_ART_MB * 1024 * 1024) return setError(`That's ${(f.size / 1048576).toFixed(1)} MB. The limit is ${MAX_ART_MB} MB.`);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const fitW = Math.min(img.naturalWidth, Math.floor(img.naturalHeight * spec.aspect));
      if (fitW < spec.minW) {
        URL.revokeObjectURL(url);
        setError(`Too small: needs at least ${spec.minW}×${minHeight(slot.kind)} (${spec.aspectLabel}). Yours is ${img.naturalWidth}×${img.naturalHeight}.`);
        return;
      }
      setFile(f);
      setPreview(url);
      setNat({ w: img.naturalWidth, h: img.naturalHeight });
      setCrop(null);
      setEditing(true);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError("Your browser couldn't open that image."); };
    img.src = url;
  }

  function clear() {
    setFile(null);
    setPreview(null);
    setNat(null);
    setCrop(null);
    setEditing(false);
    if (input.current) input.current.value = "";
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const q = new URLSearchParams({ kind: slot.kind, target });
      if (crop) q.set("crop", cropParam(crop));
      const res = await fetch(`/api/artwork?${q}`, {
        method: "PUT", body: file, headers: { "Content-Type": file.type },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status})`);
      clear();
      setDone(body.status === "APPROVED" ? "It's live." : "Sent. It shows up for everyone once a mod or admin approves it.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  const shown = (slot.pending ? artworkSrc(slot.pending.id, 1280) : slot.current ? artworkSrc(slot.current.id, 1280) : null);
  const framed = Boolean(preview && crop);
  const state = framed ? "Preview (not sent yet)" : slot.pending ? "Waiting for staff approval" : slot.current ? "Live" : slot.kind.startsWith("STILL_") ? "Empty slot" : "Using Reef art";
  const portrait = spec.aspect < 1;
  const round = slot.kind === "AVATAR";
  const id = `art-${slot.kind}`;

  return (
    <div className={`grid gap-4 ${portrait || round ? "sm:grid-cols-[150px_minmax(0,1fr)]" : "sm:grid-cols-[240px_minmax(0,1fr)]"}`}>
      {editing && preview && nat ? (
        <CropEditor
          src={preview} natW={nat.w} natH={nat.h} kind={slot.kind} initial={crop}
          onDone={(c) => { setCrop(c); setEditing(false); }}
          // Closing the editor before ever framing it drops the pick.
          onCancel={() => (crop ? setEditing(false) : clear())}
        />
      ) : null}
      <div className={`relative overflow-hidden border border-line bg-surface-2 ${round ? "mx-auto w-full max-w-[150px] rounded-full" : "rounded-[var(--radius-control)]"}`} style={{ aspectRatio: String(spec.aspect) }}>
        {preview && nat && crop ? (
          <button type="button" className="group absolute inset-0 block w-full" onClick={() => setEditing(true)} aria-label={`Adjust the framing of your ${spec.label.toLowerCase()}`}>
            <CropPreview src={preview} natW={nat.w} natH={nat.h} crop={crop} className="h-full w-full" />
            <span className="absolute inset-0 grid place-items-center bg-[rgb(3_6_12/.55)] text-sm font-semibold text-[var(--on-art)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Adjust</span>
          </button>
        ) : shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview or our own artwork route
          <img src={shown} alt="" className="art-fill" />
        ) : (
          <div className="grid h-full place-items-center p-3 text-center text-xs text-muted"><span><Icon name="image" size={20} /><br />{slot.kind.startsWith("STILL_") ? "No still yet" : `No custom ${spec.label.toLowerCase()}`}</span></div>
        )}
        <span className={`pill absolute ${round ? "bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap" : "left-2 top-2"} ${framed ? "badge-info" : slot.pending ? "badge-pending" : slot.current ? "badge-clean" : ""}`}>{state}</span>
      </div>

      <div className="min-w-0">
        <p className="font-semibold">{spec.label} <span className="mono text-xs text-muted">{spec.aspectLabel} · min {spec.minW}×{minHeight(slot.kind)}</span></p>
        <p className="mt-1 text-sm text-muted">{spec.hint} You frame it in the editor; we re-save it, which also strips any hidden data in the file.</p>

        {slot.rejected && !slot.pending ? (
          <p className="mt-2 rounded-[var(--radius-control)] border border-[var(--danger)] bg-danger-bg px-3 py-2 text-sm"><strong>Sent back:</strong> {slot.rejected.note}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="btn btn-sm cursor-pointer"><Icon name="upload" size={14} /> {slot.current || slot.pending ? "Choose a new image" : "Choose image"}</label>
          <input id={id} ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          {file ? (
            <>
              <button type="button" className="btn btn-sm" onClick={() => setEditing(true)} disabled={busy}>Adjust framing</button>
              <button type="button" className="btn btn-sm btn-primary" onClick={send} disabled={busy || !crop}>{busy ? "Uploading…" : autoApprove ? "Put it up" : "Send for approval"}</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={clear} disabled={busy}>Cancel</button>
            </>
          ) : null}
          {!file && slot.pending ? (
            <form action={removeArt.bind(null, slot.pending.id, "PENDING")}><button className="btn btn-sm btn-ghost">Withdraw</button></form>
          ) : null}
          {!file && slot.current ? (
            <form action={removeArt.bind(null, slot.current.id, "APPROVED")} onSubmit={(e) => { if (!confirm(`Remove this ${spec.label.toLowerCase()}? The Reef art comes back.`)) e.preventDefault(); }}>
              <button className="btn btn-sm btn-ghost">Remove</button>
            </form>
          ) : null}
        </div>
        <p role="status" className="mt-2 text-sm">
          {error ? <span className="text-danger">{error}</span> : done ? <span className="text-success">{done}</span> : null}
        </p>
      </div>
    </div>
  );
}
