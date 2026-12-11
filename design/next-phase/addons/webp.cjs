// renders/*.png -> gallery/img/<name>.webp (3840x2160) + gallery/img/<name>-sm.webp (1280x720)
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "renders"), out = path.join(__dirname, "gallery", "img");
fs.mkdirSync(out, { recursive: true });
(async () => { for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  const b = f.replace(".png", ""); const info = await sharp(path.join(dir, f)).webp({ quality: 82 }).toFile(path.join(out, b + ".webp"));
  await sharp(path.join(dir, f)).resize(1280, 720).webp({ quality: 80 }).toFile(path.join(out, b + "-sm.webp"));
  console.log(b, info.width + "x" + info.height, Math.round(info.size / 1024) + "KB"); } })();
