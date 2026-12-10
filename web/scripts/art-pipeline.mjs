// Art pipeline: 16:9 source PNGs -> AI upscale (Real-ESRGAN x4) -> exact 16:9 crop -> 3840x2160 master + web sizes.
//   REALESRGAN=path\to\realesrgan-ncnn-vulkan.exe node scripts/art-pipeline.mjs [srcDir] [outDir]
// Defaults: srcDir=../design/next-phase/art-src  outDir=public/art
// Fails loudly if any output is not exactly 16:9 or smaller than 3840x2160.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const W = 3840, H = 2160;
const SIZES = [3840, 1920, 1280, 640];
const exe = process.env.REALESRGAN;
const src = path.resolve(process.argv[2] ?? "../design/next-phase/art-src");
const out = path.resolve(process.argv[3] ?? "public/art");
if (!exe || !existsSync(exe)) throw new Error("Set REALESRGAN to realesrgan-ncnn-vulkan.exe");
mkdirSync(path.join(out, "master"), { recursive: true });
const tmp = path.join(os.tmpdir(), `reef-art-${Date.now()}`);
mkdirSync(tmp, { recursive: true });

const report = [];
for (const file of readdirSync(src).filter((f) => /\.(png|jpe?g|webp)$/i.test(f))) {
  const name = path.parse(file).name;
  const input = path.join(src, file);
  const meta = await sharp(input).metadata();

  // Upscale until both edges clear 4K (one x4 pass covers any source >= 960x540).
  let current = input;
  for (let pass = 0; pass < 2; pass++) {
    const m = await sharp(current).metadata();
    if (m.width >= W && m.height >= H) break;
    const next = path.join(tmp, `${name}-x4-${pass}.png`);
    execFileSync(exe, ["-i", current, "-o", next, "-n", "realesrgan-x4plus", "-f", "png"], { stdio: "ignore" });
    current = next;
  }

  // Exact 16:9 crop (cover, attention-weighted so the subject survives), then downsample to 3840x2160.
  const master = path.join(out, "master", `${name}.jpg`);
  await sharp(current).resize(W, H, { fit: "cover", position: sharp.strategy.attention, kernel: "lanczos3" })
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(master);

  for (const w of SIZES) {
    const h = Math.round((w * 9) / 16);
    const base = sharp(master).resize(w, h);
    await base.clone().webp({ quality: 82 }).toFile(path.join(out, `${name}-${w}.webp`));
    await base.clone().avif({ quality: 55 }).toFile(path.join(out, `${name}-${w}.avif`));
  }

  const check = await sharp(master).metadata();
  const ok = check.width >= W && check.height >= H && check.width * 9 === check.height * 16;
  report.push({ name, source: `${meta.width}x${meta.height}`, master: `${check.width}x${check.height}`, ok });
  if (!ok) throw new Error(`${name}: master is ${check.width}x${check.height}, not 16:9 >= 4K`);
}
rmSync(tmp, { recursive: true, force: true });
console.table(report);
