// Built-in heuristics tuned for what actually hits Discord communities:
// token grabbers, browser credential stealers, webhook exfiltration, miners,
// and PowerShell droppers. Runs without any external engine.
import { open, stat } from "node:fs/promises";
import path from "node:path";
import type { Finding, Severity, StepResult } from "./types";

const MAX_BYTES_PER_FILE = 48 * 1024 * 1024;

type Rule = { id: string; severity: Severity; desc: string; all?: RegExp[]; any?: RegExp[] };

const RULES: Rule[] = [
  {
    id: "stealer.discord_token_grabber",
    severity: "MALICIOUS",
    desc: "Reads Discord's local token storage",
    all: [/discord(canary|ptb)?[\\/]+Local Storage[\\/]+leveldb/i],
  },
  {
    id: "stealer.discord_token_regex",
    severity: "MALICIOUS",
    desc: "Contains a Discord token-matching pattern plus a webhook or upload target",
    all: [/\[\\w-\]\{24\}\\\.\[\\w-\]\{6\}|mfa\\\.\[\\w-\]\{84\}|dQw4w9WgXcQ:/, /discord(app)?\.com\/api\/webhooks|api\.telegram\.org\/bot|anonfiles|gofile\.io/i],
  },
  {
    id: "stealer.browser_credentials",
    severity: "MALICIOUS",
    desc: "Reads browser saved passwords and the key that decrypts them",
    all: [/Login Data/, /Local State/, /encrypted_key/],
  },
  {
    id: "stealer.crypto_wallets",
    severity: "MALICIOUS",
    desc: "Targets crypto wallet files",
    all: [/wallet\.dat|Exodus[\\/]+exodus\.wallet|nkbihfbeogaeaoehlefnkodbefgpgknn/i, /webhooks|telegram|upload|POST/i],
  },
  {
    id: "miner.stratum",
    severity: "MALICIOUS",
    desc: "Cryptocurrency miner",
    any: [/stratum\+(tcp|ssl):\/\//i, /\bxmrig\b/i, /cryptonight/i, /--donate-level/],
  },
  {
    id: "dropper.powershell_cradle",
    severity: "MALICIOUS",
    desc: "Downloads and executes code in memory",
    any: [
      /IEX\s*\(\s*(New-Object\s+(System\.)?Net\.WebClient|iwr|Invoke-WebRequest)/i,
      /\.DownloadString\(.{0,200}\)\s*\|\s*(IEX|Invoke-Expression)/i,
      /powershell(\.exe)?\s+.{0,80}-(e|enc|encodedcommand)\s+[A-Za-z0-9+/=]{40,}/i,
    ],
  },
  {
    id: "evasion.defender_tamper",
    severity: "MALICIOUS",
    desc: "Disables or excludes paths from Windows Defender",
    any: [/Set-MpPreference\s+.{0,40}-Disable/i, /Add-MpPreference\s+.{0,40}-Exclusion/i, /DisableAntiSpyware/i],
  },
  {
    id: "exfil.discord_webhook",
    severity: "WARN",
    desc: "Hardcoded Discord webhook URL (common exfiltration channel)",
    any: [/discord(app)?\.com\/api\/webhooks\/\d{16,20}\//i],
  },
  {
    id: "exfil.telegram_bot",
    severity: "WARN",
    desc: "Hardcoded Telegram bot API endpoint",
    any: [/api\.telegram\.org\/bot\d+:/i],
  },
  {
    id: "persistence.run_key",
    severity: "WARN",
    desc: "Writes a Windows auto-start registry key",
    any: [/Software\\+Microsoft\\+Windows\\+CurrentVersion\\+Run\b/i],
  },
  {
    id: "secret.discord_bot_token",
    severity: "WARN",
    desc: "Looks like a hardcoded Discord token; rotate it",
    any: [/\b[MN][A-Za-z\d]{23,25}\.[\w-]{6}\.[\w-]{27,38}\b/],
  },
  {
    id: "obfuscation.packed_js",
    severity: "WARN",
    desc: "Heavily obfuscated JavaScript",
    any: [/eval\(function\(p,a,c,k,e,[dr]\)/, /_0x[a-f0-9]{4,6}\[\s*'\\x/],
  },
];

async function readText(file: string): Promise<string> {
  const size = (await stat(file)).size;
  const n = Math.min(size, MAX_BYTES_PER_FILE);
  const fh = await open(file, "r");
  try {
    const buf = Buffer.alloc(n);
    await fh.read(buf, 0, n, 0);
    // latin1 keeps ASCII strings inside binaries intact; utf16le catches .NET/Win32 wide strings.
    return buf.toString("latin1") + "\n" + buf.toString("utf16le");
  } finally {
    await fh.close();
  }
}

export async function heuristicsScan(files: string[], root: string): Promise<StepResult> {
  const findings: Finding[] = [];
  for (const file of files) {
    const text = await readText(file);
    const rel = path.relative(root, file) || path.basename(file);
    for (const r of RULES) {
      const hit = r.all ? r.all.every((re) => re.test(text)) : (r.any ?? []).some((re) => re.test(text));
      if (hit) findings.push({ engine: "heuristics", severity: r.severity, rule: r.id, path: rel, detail: r.desc });
    }
  }
  const blocking = findings.filter((f) => f.severity === "MALICIOUS" || f.severity === "POLICY");
  return {
    status: blocking.length ? "FAILED" : "PASSED",
    detail: `${files.length} file(s) inspected, ${findings.length} finding(s)`,
    findings,
  };
}
