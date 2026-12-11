// Build every game folder that has an index.html into dist/<slug>/.
import { readdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const games = readdirSync(".", { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${d.name}/index.html`))
  .map((d) => d.name);

for (const g of games) {
  console.log(`\n== ${g}`);
  execSync("npx vite build --config vite.config.ts", { stdio: "inherit", env: { ...process.env, GAME: g } });
}
