# The Reef

A members-only launcher and store for **The Pod** Discord server: post AI-made games, team up in projects, hand out access keys on your own terms, and never download anything that hasn't passed the malware pipeline.

- `design/`: GPT's design system (`tokens.css`, `DESIGN.md`, 7 interactive keyframes).
- `web/`: Claude's implementation (Next.js 16, Prisma 7, Auth.js v5, Tailwind 4).
- `web/scanner/`: scan worker + engines + YARA rules.
- `docker-compose.yml`, `scanner/`: ClamAV daemon and the worker image (with YARA).

## Run it locally

```powershell
cd web
copy .env.example .env      # then fill in the values below
npm install
npx prisma migrate dev
npm run db:seed             # optional: demo games, project, keys, chat
npm run dev                 # http://localhost:3000
npm run scanner             # second terminal: the scan worker
```

With `DEV_LOGIN=true` (never in production), the sign-in page has a "Dev login" box for seeded users. `nova` is a site admin and owns the Salt Relay project. Demo keys to redeem as another user: `POD-TEST1-NEONX-DRIFT-AAAAA` (tester, 3 downloads/day) and `POD-CONTR-NEONX-DRIFT-BBBBB` (contributor).

Remove the demo data again (keeps real Discord accounts and their content): `npx tsx scripts/clear-demo.ts` for a dry run, then `--apply`.

## Discord sign-in, limited to The Pod

1. Create an application at https://discord.com/developers/applications. Under **OAuth2**, add the redirects `http://localhost:3000/api/auth/callback/discord` and `https://thereef.games/api/auth/callback/discord`.
2. Put the client ID and secret in `AUTH_DISCORD_ID` / `AUTH_DISCORD_SECRET`.
3. In Discord, enable Developer Mode, right-click The Pod, choose **Copy Server ID**, and set `POD_GUILD_ID`. Optionally set `POD_REQUIRED_ROLE_ID` to require a member role.
4. Put your own Discord user ID in `ADMIN_DISCORD_IDS` to get the Scan review page.

No bot is needed. The OAuth scope `guilds.members.read` lets the site ask Discord whether the user is in the guild. People who aren't members, or haven't finished the server's rules screening, land on `/denied`. Membership is re-checked every `POD_RECHECK_HOURS` (default 1), and again within 10 minutes before sensitive actions (uploads, publishing, creating or redeeming keys), so leaving or getting kicked from The Pod removes site access. If Discord itself is unreachable, existing sessions get at most `POD_MAX_GRACE_HOURS` (default 6) of grace. `ADMIN_DISCORD_IDS` is synced both ways on every sign-in.

## Malware scanning

Every upload streams into `storage/quarantine/` with a random name and no executable extension. The worker then runs:

| Step | What it catches |
| --- | --- |
| Fingerprint | SHA-256; the file must still match at scan time; re-uploads of quarantined hashes are refused |
| Unpack & audit | zip-slip, zip bombs (ratio, total size, entry count), nesting deeper than 3, disguised executables (`cover.png` that's really a PE), double extensions, `.scr/.hta/.lnk/.vbs`… |
| ClamAV | signature + heuristic scan via clamd (`scanner/clamd.conf` enables PUA, heuristics, broken executables, encrypted archives) |
| YARA | `web/scanner/rules/index.yar` (token grabbers, browser stealers, miners, PowerShell cradles, Defender tampering). You can include community packs |
| Pod heuristics | built-in token-grabber, stealer, miner, dropper and webhook-exfil rules that run even without external engines |
| Sandbox | optional: set `SANDBOX_URL` to a bridge in front of CAPE/Cuckoo (contract in `engines/sandbox.ts`) |

Any MALICIOUS or POLICY finding moves the build to **Quarantined**, and a published game whose build goes bad is pulled from the store. Downloads are served only for **Clean** builds. A game's public download is the build an admin explicitly **promotes to release** (Publish / Make release); newer clean builds stay test-only for testers and up until promoted. Clean builds are re-queued every `RESCAN_DAYS` days so new signatures catch old uploads; a rescan that can't complete marks the build ERROR (locked), never Clean. Uploads are limited by `MAX_UPLOAD_MB`, `MAX_PENDING_PER_USER` (default 3 builds in the queue) and `USER_QUOTA_MB` (default 5 GB).

Start the real engines with `docker compose up -d` (ClamAV takes a few minutes to download signatures the first time). **In production keep `SCAN_ALLOW_MISSING_ENGINES=false`**: if an engine is down, builds go to ERROR instead of passing.

`npm run scanner:selftest` runs six crafted samples through the real worker (clean game, token grabber, miner, zip-slip, disguised exe, PowerShell dropper).

## Access keys

Owners (and admins, below admin level) create keys for a game or a project and set:
- **role** granted: viewer, tester, contributor, or admin (admin keys are owner-only)
- **max uses**, **expiry**, and **downloads per day** for each holder
- whether access **ends when the key expires**

Keys look like `POD-XXXXX-XXXXX-XXXXX-XXXXX` (100 bits). Only a SHA-256 hash is stored, so the plaintext is shown once. Redemption is atomic, so concurrent redeems can't exceed max uses, and a key can only upgrade a role, never downgrade one. Redeeming shows a preview (destination, role, limits) before you accept. Revoking a key blocks new redemptions **and** removes the access it granted, everywhere (catalog, library, downloads, key admin).

## Production notes

Live address: **https://thereef.games**. In production set `AUTH_URL="https://thereef.games"` and serve over HTTPS only (Auth.js uses secure cookies on https).


- Switch `datasource` in `prisma/schema.prisma` to `postgresql` and run the worker as its own service against the same DB and storage volume.
- The dev SQLite database lives at `web/data/dev.db` (gitignored); `docker compose` mounts `web/data` into the scanner.
- Set `DEV_LOGIN=false`, `SCAN_ALLOW_MISSING_ENGINES=false`, and a strong `AUTH_SECRET`.
- Put storage on a volume the web app can read but never executes from. The worker never runs uploads.
