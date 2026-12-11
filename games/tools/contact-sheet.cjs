// Render every SVG in a folder onto one PNG contact sheet (for reviewing art).
// Usage: node tools/contact-sheet.cjs <svg-folder> <out.png>   (needs ../web/node_modules/sharp)
const path = require("path");
const fs = require("fs");
const sharp = require(path.join(__dirname, "..", "..", "web", "node_modules", "sharp"));

const [dir, out] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
const CELL = 220, LABEL = 22, COLS = 6;
(async () => {
  const tiles = [];
  for (const [i, f] of files.entries()) {
    const png = await sharp(fs.readFileSync(path.join(dir, f)), { density: 288 })
      .resize(CELL - 20, CELL - LABEL - 20, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer();
    const label = Buffer.from(`<svg width="${CELL}" height="${LABEL}" xmlns="http://www.w3.org/2000/svg"><text x="6" y="16" font-family="Segoe UI, sans-serif" font-size="13" fill="#e9e4d8">${f.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></svg>`);
    const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL;
    tiles.push({ input: png, left: x + 10, top: y + 10 }, { input: label, left: x, top: y + CELL - LABEL });
  }
  const rows = Math.ceil(files.length / COLS);
  await sharp({ create: { width: COLS * CELL, height: rows * CELL, channels: 4, background: "#0b1a2a" } })
    .composite(tiles).png().toFile(out);
  console.log(`${files.length} sprites -> ${out}`);
})();
