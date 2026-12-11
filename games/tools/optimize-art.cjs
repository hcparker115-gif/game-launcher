// Make web-sized copies of each game's painted art: art/painted/*.png -> art/web/*.webp.
// Sources stay untouched (they're also the masters for Reef store covers).
// Usage: node tools/optimize-art.cjs [slug ...]
const path = require("path");
const fs = require("fs");
const sharp = require(path.join(__dirname, "..", "..", "web", "node_modules", "sharp"));

const root = path.join(__dirname, "..");
const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "art", "painted")));

(async () => {
  for (const slug of slugs) {
    const src = path.join(root, slug, "art", "painted");
    const out = path.join(root, slug, "art", "web");
    fs.mkdirSync(out, { recursive: true });
    for (const f of fs.readdirSync(src).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
      // Covers go to the Reef store pipeline, not into the game bundle.
      if (/^cover/i.test(f)) continue;
      const dest = path.join(out, f.replace(/\.\w+$/, ".webp"));
      const info = await sharp(path.join(src, f)).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 72, effort: 5 }).toFile(dest);
      console.log(`${slug}/${f} -> ${path.basename(dest)} ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
    }
  }
})();
