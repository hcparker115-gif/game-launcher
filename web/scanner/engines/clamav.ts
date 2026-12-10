// ClamAV via clamd's INSTREAM protocol over TCP.
// clamd unpacks archives itself, so the original upload is scanned as-is.
import { createReadStream } from "node:fs";
import net from "node:net";
import { EngineUnavailable, type StepResult } from "./types";

function clamdCommand(cmd: string, body?: (sock: net.Socket) => Promise<void>, timeoutMs = 10 * 60_000): Promise<string> {
  const host = process.env.CLAMD_HOST ?? "127.0.0.1";
  const port = Number(process.env.CLAMD_PORT ?? "3310");
  return new Promise((resolve, reject) => {
    const sock = net.createConnection({ host, port });
    let reply = "";
    let connected = false;
    sock.setTimeout(timeoutMs, () => sock.destroy(new Error("clamd timeout")));
    sock.on("connect", async () => {
      connected = true;
      sock.write(`z${cmd}\0`);
      try {
        if (body) await body(sock);
      } catch (e) {
        sock.destroy(e as Error);
      }
    });
    sock.on("data", (d) => (reply += d.toString("utf8")));
    sock.on("end", () => resolve(reply.replace(/\0+$/, "").trim()));
    sock.on("error", (e: NodeJS.ErrnoException) => {
      if (!connected && (e.code === "ECONNREFUSED" || e.code === "ENOTFOUND" || e.code === "EHOSTUNREACH")) {
        reject(new EngineUnavailable(`clamd not reachable at ${host}:${port}`));
      } else reject(e);
    });
  });
}

export async function clamavVersion() {
  return clamdCommand("VERSION");
}

export async function clamavScan(file: string, displayName: string): Promise<StepResult> {
  const version = await clamavVersion();
  const reply = await clamdCommand("INSTREAM", async (sock) => {
    for await (const chunk of createReadStream(file, { highWaterMark: 64 * 1024 }) as AsyncIterable<Buffer>) {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(chunk.length);
      if (!sock.write(len) || !sock.write(chunk)) await new Promise((r) => sock.once("drain", r));
    }
    sock.write(Buffer.alloc(4)); // zero-length chunk ends the stream
  });

  // "stream: OK" | "stream: Win.Trojan.X FOUND" | "INSTREAM size limit exceeded. ERROR"
  if (/ OK$/.test(reply)) return { status: "PASSED", detail: `No signatures matched (${version})`, findings: [] };
  const found = reply.match(/^stream: (.+) FOUND$/);
  if (found) {
    return {
      status: "FAILED",
      detail: `Signature match: ${found[1]}`,
      findings: [{ engine: "clamav", severity: "MALICIOUS", rule: found[1], path: displayName, detail: version }],
    };
  }
  return { status: "ERROR", detail: `clamd: ${reply}`, findings: [] };
}
