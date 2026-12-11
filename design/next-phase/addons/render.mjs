// Render add-on frames to a 3840x2160 PNG with headless Edge (1920x1080 @2x).
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const only = process.argv[2];
for (const f of readdirSync(path.join(here, "frames")).filter((f) => f.endsWith(".html") && (!only || f.startsWith(only)))) {
  const out = path.join(here, "renders", f.replace(".html", ".png"));
  execFileSync(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=1920,1080", "--virtual-time-budget=6000", "--allow-file-access-from-files", `--screenshot=${out}`, pathToFileURL(path.join(here, "frames", f)).href], { stdio: "ignore" });
  console.log("rendered", path.basename(out));
}
