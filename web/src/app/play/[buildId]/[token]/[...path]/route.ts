// Serves one file of a playable build, straight out of its scanned-Clean zip.
// The response sandboxes the document (opaque origin: no cookies, no storage,
// no reaching the rest of The Reef) and only lets it load from this server.
import { Readable } from "node:stream";
import { canPlayBuild, openPlayFile, verifyPlayToken } from "@/lib/play";

const CSP = [
  "sandbox allow-scripts allow-pointer-lock allow-orientation-lock",
  "default-src 'self' data: blob:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "form-action 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

function fail(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(_req: Request, ctx: RouteContext<"/play/[buildId]/[token]/[...path]">) {
  const { buildId, token, path } = await ctx.params;
  const user = await verifyPlayToken(buildId, token);
  if (!user) return fail(401);
  const build = await canPlayBuild(user, buildId);
  if (!build) return fail(403);

  const rel = path.map((p) => decodeURIComponent(p)).join("/");
  if (rel.split("/").some((p) => p === ".." || p === "." || p === "")) return fail(400);
  const file = await openPlayFile(build.storagePath, rel);
  if (!file) return fail(404);

  return new Response(Readable.toWeb(file.stream) as ReadableStream, {
    headers: {
      "Content-Type": file.type,
      "Content-Length": String(file.size),
      "Content-Security-Policy": CSP,
      // The sandboxed page's module scripts are CORS requests from origin "null".
      // Safe: the token is in the path, no cookies are involved.
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
