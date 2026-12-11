// renders/*.png -> gallery/img/*.webp at full 3840x2160 (the art rule: 16:9, 4K minimum).
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "renders");
const out = path.join(__dirname, "gallery", "img");
fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".png"))) {
    const info = await sharp(path.join(dir, f)).webp({ quality: 84 }).toFile(path.join(out, f.replace(".png", ".webp")));
    console.log(f, info.width + "x" + info.height, Math.round(info.size / 1024) + "KB");
  }
})();
