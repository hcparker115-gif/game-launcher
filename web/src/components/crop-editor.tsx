"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { ART_SPECS, centeredCrop, minHeight, type ArtKind, type CropRect } from "@/lib/artwork-spec";

const MAX_ZOOM = 8;

/**
 * Frame an image for a slot: drag to move, wheel / pinch / slider to zoom.
 * The frame always has the slot's exact shape, so what you see is what gets
 * saved. Works in the image's own pixels; the server re-checks the numbers.
 */
export function CropEditor({ src, natW, natH, kind, initial, onDone, onCancel }: {
  src: string; natW: number; natH: number; kind: ArtKind; initial?: CropRect | null;
  onDone: (c: CropRect) => void; onCancel: () => void;
}) {
  const spec = ART_SPECS[kind];
  const { aspect } = spec;
  // Widest crop of the right shape; zoom 1 = that, zoom z = 1/z of it.
  const base = Math.min(natW, natH * aspect);
  const zMax = Math.max(1, Math.min(MAX_ZOOM, base / spec.minW));

  const start = initial ?? centeredCrop(kind, natW, natH);
  // One state object so every gesture is a single pure update.
  const [view, setView] = useState(() => ({ z: clamp(base / start.width, 1, zMax), left: start.left, top: start.top }));
  const { z } = view;
  const pos = view;
  const [frameW, setFrameW] = useState(0);
  const frameWRef = useRef(0);
  const [grid, setGrid] = useState(true);

  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; z: number } | null>(null);

  const cropW = base / z;
  const cropH = cropW / aspect;
  const s = frameW ? frameW / cropW : 0;

  /** Keep the crop inside the image. */
  const fit = useCallback((left: number, top: number, w: number) => ({
    left: clamp(left, 0, natW - w),
    top: clamp(top, 0, natH - w / aspect),
  }), [natW, natH, aspect]);

  /** Zoom (to a value, or by a function of the current zoom), keeping the image point under frame position (fx, fy) still. */
  const zoomAt = useCallback((to: number | ((z: number) => number), fx: number, fy: number) => {
    setView((v) => {
      const nz = clamp(typeof to === "function" ? to(v.z) : to, 1, zMax);
      const fw = frameWRef.current || 1;
      // Fraction of the frame the anchor sits at; the same image point stays there.
      const ax = fx / fw, ay = fy / (fw / aspect);
      const ow = base / v.z, nw = base / nz;
      const p = fit(v.left + ax * (ow - nw), v.top + ay * ((ow - nw) / aspect), nw);
      return { z: nz, ...p };
    });
  }, [base, zMax, aspect, fit]);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { frameWRef.current = e.contentRect.width; setFrameW(e.contentRect.width); });
    ro.observe(el);
    // Wheel zoom needs a non-passive listener to stop the page scrolling.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt((cur) => cur * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", onWheel); };
  }, [zoomAt]);

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), z };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !s) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const r = frame.current!.getBoundingClientRect();
      zoomAt(pinch.current.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    setView((v) => ({ ...v, ...fit(v.left - dx / s, v.top - dy / s, base / v.z) }));
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = (e.shiftKey ? 0.1 : 0.02) * cropW;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      setView((v) => ({ ...v, ...fit(v.left + dx, v.top + dy, base / v.z) }));
    } else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt((c) => c * 1.1, frameW / 2, frameW / aspect / 2); }
    else if (e.key === "-") { e.preventDefault(); zoomAt((c) => c / 1.1, frameW / 2, frameW / aspect / 2); }
  }

  const center = () => setView((v) => ({ ...v, ...fit((natW - base / v.z) / 2, (natH - base / v.z / aspect) / 2, base / v.z) }));
  const reset = () => setView({ z: 1, ...fit((natW - base) / 2, (natH - base / aspect) / 2, base) });

  function done() {
    const width = Math.min(natW, Math.floor(cropW));
    const height = Math.min(natH, Math.round(width / aspect));
    onDone({ left: Math.round(clamp(pos.left, 0, natW - width)), top: Math.round(clamp(pos.top, 0, natH - height)), width, height });
  }

  const outW = Math.min(spec.widths[spec.widths.length - 1], Math.floor(cropW));
  const soft = outW < spec.widths[spec.widths.length - 1] && Math.floor(cropW) < spec.widths[spec.widths.length - 1];
  const round = kind === "AVATAR";
  // Frames: tall ones are limited by height so the whole thing fits on screen.
  const frameStyle: CSSProperties = { aspectRatio: String(aspect), width: `min(100%, calc(min(58vh, 640px) * ${aspect}))` };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="crop-title"
      onCancel={(e) => { e.preventDefault(); onCancel(); }}
      className="m-auto w-[min(960px,calc(100vw-32px))] max-w-none rounded-[var(--radius-card,16px)] border border-line bg-surface-1 p-0 text-[var(--text)] backdrop:bg-[rgb(3_6_12/.78)] backdrop:backdrop-blur-sm"
    >
      <div className="card-pad">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="crop-title">Frame your {spec.label.toLowerCase()}</h2>
            <p className="mt-1 text-sm text-muted max-sm:hidden">Drag the picture to move it. Zoom with the slider, your mouse wheel or a pinch. Put what matters in the middle: pages trim the edges on small screens.</p>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel} aria-label="Close without saving"><Icon name="x" size={16} /></button>
        </div>

        <div className="mt-4 flex justify-center rounded-[var(--radius-control)] bg-[#05080e] p-3">
          <div
            ref={frame}
            role="application"
            tabIndex={0}
            aria-label={`Crop area. Arrow keys move, plus and minus zoom. Showing ${Math.round(cropW)} by ${Math.round(cropH)} pixels of your image.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
            className="relative cursor-grab touch-none select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:cursor-grabbing"
            style={frameStyle}
          >
            {s ? (
              // eslint-disable-next-line @next/next/no-img-element -- local file the member just picked
              <img
                src={src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left"
                style={{ width: natW * s, height: natH * s, transform: `translate(${-pos.left * s}px, ${-pos.top * s}px)` }}
              />
            ) : null}
            {round ? <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgb(3_6_12/.62)] ring-2 ring-[rgb(243_247_255/.8)]" /> : <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[rgb(243_247_255/.8)]" />}
            {grid ? (
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute inset-y-0 left-1/3 w-px bg-[rgb(243_247_255/.35)]" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-[rgb(243_247_255/.35)]" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-[rgb(243_247_255/.35)]" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-[rgb(243_247_255/.35)]" />
                <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2">
                  <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[rgb(243_247_255/.85)]" />
                  <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[rgb(243_247_255/.85)]" />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <p className="mt-2 text-xs text-muted sm:hidden">Drag to move. Pinch or use the slider to zoom.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex min-w-[220px] flex-1 items-center gap-3 text-sm">
            <span className="text-muted">Zoom</span>
            <input
              type="range" min={1} max={zMax} step={0.01} value={z}
              disabled={zMax <= 1}
              onChange={(e) => zoomAt(Number(e.target.value), frameW / 2, frameW / aspect / 2)}
              className="flex-1 accent-[var(--accent)]"
              aria-valuetext={`${z.toFixed(1)} times`}
            />
            <span className="mono w-10 text-right text-xs text-muted">{z.toFixed(1)}×</span>
          </label>
          <button type="button" className="btn btn-sm" onClick={center}>Center</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={reset}>Reset</button>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> Guides</label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="mono text-xs text-muted">
            {Math.round(cropW)}×{Math.round(cropH)} of {natW}×{natH} · saved at {outW}×{Math.round(outW / aspect)}
            {soft ? <span className="ml-2 text-[var(--warning,#e8b44c)]">may look soft on large screens</span> : null}
            {zMax <= 1 ? <span className="ml-2">· image is the minimum size ({spec.minW}×{minHeight(kind)}), so zoom is off</span> : null}
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel}>Cancel</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={done}>Use this framing</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

/** Shows a crop of an image at any size, no canvas: pure CSS percentages. */
export function CropPreview({ src, natW, natH, crop, className = "", style }: {
  src: string; natW: number; natH: number; crop: CropRect; className?: string; style?: CSSProperties;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${crop.width} / ${crop.height}`, ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local file the member just picked */}
      <img
        src={src}
        alt=""
        className="absolute max-w-none"
        style={{
          width: `${(natW / crop.width) * 100}%`,
          height: `${(natH / crop.height) * 100}%`,
          left: `${(-crop.left / crop.width) * 100}%`,
          top: `${(-crop.top / crop.height) * 100}%`,
        }}
      />
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(Math.max(n, lo), Math.max(lo, hi));
}
