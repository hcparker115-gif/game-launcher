// Fills gallery/index.html's layout sections -> gallery/page.html
import { readFileSync, writeFileSync } from "node:fs";
const L = [
  ["1", "soundings", "Soundings", "GPT · matched Claude's Bridge Deck", "One masthead across the top holds the five destinations, search, the Inbox and your account. The sidebar's width goes back to the covers.",
    "Browsing with the Inbox drawer open", "Playing: the masthead shrinks to a 48px session strip. Phone: bottom tabs",
    "A mixed crowd. Nothing to learn, and everything is one click away.", "Long names or many staff menus can crowd one row. Pod and Staff fold into More first.", "Replace shell.tsx's rail with the masthead, then add the Inbox drawer and Ctrl+K."],
  ["2", "rail", "Command Rail", "Claude · with Chart Folio's object list from GPT", "Keeps today's sidebar but makes it smarter: counts on Chat and Staff, plus a \"Jump back in\" list of your real games and projects. The top bar becomes the HUD.",
    "Rail pinned open, with Jump back in", "Playing: the rail turns into a session column. Phone: the rail becomes a 5-tab bar",
    "People who already know the site. It's the cheapest change from today.", "Still spends 272px on navigation when pinned. It collapses to 84px icons.", "Mostly edits to shell.tsx, with the same Inbox and search as everywhere else."],
  ["3", "dock", "Keel Dock", "GPT · matched Claude's Sonar Dock", "Navigation lives in a glass dock at the bottom, where a thumb or controller already is. Search and trays open upward from it.",
    "Library, with search open above the dock", "Playing: the dock becomes a transport row, and achievements show in its title slot. Phone: Exit, Saving, Report and More under the game",
    "Phones, couch play and controllers.", "Desktop users have to learn to look down. Pages need bottom padding for the dock.", "A new dock component, with content padding and safe-area handling."],
  ["4", "watch", "Watch Desk", "GPT · merged with Claude's Chart Table", "A right-hand watch column keeps your Inbox in view on every page, with a \"This game\" tab for context. During play it hosts the report form beside the running game.",
    "A game page with the watch column", "Playtest: the report form sits beside the game, which keeps running. Phone: one Inbox bar",
    "Playtest nights, moderators and busy teams.", "Takes 380px from the covers and can make browsing feel like a task list. It collapses and remembers your choice.", "A second column in the shell, with the report form moved into a side pane."],
  ["5", "index", "Chart Index", "GPT · merged with Claude's Periscope", "Pages get the whole screen and a thin location bar. One Index button opens a full nautical-chart map of the site, with your Inbox and recent games.",
    "The Index open over Library", "Playing: one floating strip with Exit, Cloud, Report and Index. Phone: art first",
    "Showing off the art, and first-time members finding their way.", "Routine trips take two clicks. Search and Inbox stay one click away to make up for it.", "A full-screen Index sheet, and the page chrome reduced to one bar."],
];
const sec = ([n, key, name, who, idea, capA, capB, best, cost, build]) => {
  const fA = `${n}a-${key}-${key === "index" ? "open" : "browse"}`;
  const fB = `${n}b-${key}-play`;
  return `<section class="band layout" id="l${n}"><div class="wrap">
  <div class="head"><span class="num">${n}</span><h2>${name}</h2><span class="who">${who}</span></div>
  <p>${idea}</p>
  <div class="shots">
    <figure><a href="img/${fA}.webp" target="_blank" rel="noopener"><img src="img/${fA}.webp" alt="${name}: ${capA}" loading="lazy"></a><figcaption>${capA}</figcaption></figure>
    <figure><a href="img/${fB}.webp" target="_blank" rel="noopener"><img src="img/${fB}.webp" alt="${name}: ${capB}" loading="lazy"></a><figcaption>${capB}</figcaption></figure>
  </div>
  <div class="facts"><div><b>Best for</b>${best}</div><div class="cost"><b>Cost</b>${cost}</div><div><b>To build</b>${build}</div></div>
</div></section>`;
};
const here = new URL("./gallery/", import.meta.url);
const html = readFileSync(new URL("index.html", here), "utf8").replace("<!--LAYOUTS-->", L.map(sec).join("\n"));
writeFileSync(new URL("page.html", here), html);
console.log("ok");
