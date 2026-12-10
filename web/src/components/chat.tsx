"use client";
// Project threads (GPT keyframe 06): Sending / Sent / Failed + Retry in place.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postMessage } from "@/app/actions";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/ui";

type Msg = { id: string; body: string; author: string; at: string };
type Pending = { tempId: string; body: string; state: "sending" | "failed" };

export function Chat({ projectId, channel, channels, tab, me, messages }: {
  projectId: string; channel: string; channels: string[]; tab: string; me: { name: string | null }; messages: Msg[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const list = useRef<HTMLOListElement>(null);

  // Light polling keeps threads live without a websocket server.
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [router]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length, pending.length]);

  async function send(body: string, tempId = crypto.randomUUID()) {
    setPending((p) => [...p.filter((x) => x.tempId !== tempId), { tempId, body, state: "sending" }]);
    const fd = new FormData();
    fd.set("projectId", projectId);
    fd.set("channel", channel);
    fd.set("body", body);
    try {
      const r = await postMessage(undefined, fd);
      if (r?.error) throw new Error(r.error);
      setPending((p) => p.filter((x) => x.tempId !== tempId));
      router.refresh();
    } catch {
      setPending((p) => p.map((x) => (x.tempId === tempId ? { ...x, state: "failed" } : x)));
    }
  }

  return (
    <aside className="card flex h-[640px] flex-col xl:sticky xl:top-6" aria-label="Project threads">
      <div className="border-b border-line p-4">
        <h2 className="flex items-center gap-2"><Icon name="message" /> Threads</h2>
        <nav className="mt-3 flex flex-wrap gap-1.5" aria-label="Channels">
          {channels.map((c) => (
            <Link key={c} href={`?tab=${tab}&ch=${c}`} aria-current={c === channel ? "page" : undefined}
              className={`mono rounded-full px-2.5 py-1 text-xs ${c === channel ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text"}`}>
              #{c}
            </Link>
          ))}
        </nav>
      </div>
      <ol ref={list} className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m) => (
          <li key={m.id} className="flex gap-3">
            <Avatar name={m.author} size={30} />
            <div className="min-w-0">
              <p className="text-sm"><strong>{m.author}</strong> <time dateTime={new Date(m.at).toISOString()} suppressHydrationWarning className="mono ml-1 text-xs text-muted">{new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></p>
              <p className="mt-0.5 text-sm whitespace-pre-wrap break-words">{m.body}</p>
            </div>
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.tempId} className="flex gap-3 opacity-90">
            <Avatar name={me.name} size={30} />
            <div className="min-w-0">
              <p className="text-sm"><strong>{me.name}</strong>
                <span className={`mono ml-2 text-xs ${p.state === "failed" ? "text-danger" : "text-muted"}`}>{p.state === "failed" ? "Failed to send" : "Sending…"}</span>
              </p>
              <p className="mt-0.5 text-sm whitespace-pre-wrap break-words">{p.body}</p>
              {p.state === "failed" ? <button className="link mt-1 text-xs font-semibold" onClick={() => send(p.body, p.tempId)}>Retry</button> : null}
            </div>
          </li>
        ))}
        {!messages.length && !pending.length ? <li className="text-sm text-muted">No messages in #{channel} yet.</li> : null}
      </ol>
      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          const body = draft.trim();
          if (!body) return;
          setDraft("");
          send(body);
        }}
      >
        <label htmlFor="chat-input" className="sr-only">Message #{channel}</label>
        <input id="chat-input" className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message #${channel}`} maxLength={4000} autoComplete="off" />
        <button className="btn btn-primary" aria-label="Send"><Icon name="arrow" /></button>
      </form>
    </aside>
  );
}
