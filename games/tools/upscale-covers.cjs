// Make 3840x2160 versions of every painted 16:9 image (The Reef wants 4K art).
// The painter's output is 1664x936, so each painting goes through Real-ESRGAN x4plus
// on the GPU (6656x3744, real reconstructed detail), then Lanczos down to exactly 3840x2160.
// Falls back to a plain Lanczos upscale when the upscaler isn't installed.
//
//   node tools/upscale-covers.cjs            (uses %REALESRGAN% or ~/tools/realesrgan)
const path = require("path");
const fs = require("fs");
const os = require("os");
const { execFileSync } = require("child_process");
const sharp = require(path.join(__dirname, "../../web/node_modules/sharp"));

const root = path.join(__dirname, "..");
const exeDir = process.env.REALESRGAN || path.join(os.homedir(), "tools", "realesrgan");
const exe = path.join(exeDir, process.platform === "win32" ? "realesrgan-ncnn-vulkan.exe" : "realesrgan-ncnn-vulkan");
const haveAi = fs.existsSync(exe);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "reef-upscale-"));

(async () => {
  console.log(haveAi ? `Real-ESRGAN: ${exe}` : "Real-ESRGAN not found, using Lanczos only");
  for (const game of ["lantern-dive", "tidepool-merge", "reef-wardens"]) {
    const dir = path.join(root, game, "art/painted");
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".png"))) {
      const src = path.join(dir, f);
      const out = path.join(dir, f.replace(/\.png$/, "-4k.jpg"));
      let input = src;
      if (haveAi) {
        input = path.join(tmp, `${game}-${f}`);
        execFileSync(exe, ["-i", src, "-o", input, "-n", "realesrgan-x4plus", "-s", "4"], { cwd: exeDir, stdio: "ignore" });
      }
      await sharp(input)
        .resize(3840, 2160, { kernel: "lanczos3", fit: "cover" })
        .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
        .toFile(out);
      const m = await sharp(out).metadata();
      console.log(`${game}/${f} -> ${path.basename(out)} ${m.width}x${m.height}${haveAi ? " (AI)" : " (Lanczos)"}`);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
})();
