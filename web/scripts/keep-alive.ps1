# Keeps The Reef running on this PC. Safe to run any time: it only starts what's down.
# A scheduled task ("The Reef keep-alive") runs it every 2 minutes while you're signed in,
# so after a reboot or a crash everything comes back on its own:
#   ClamAV (clamd + signature updater) -> scanner -> web server -> Cloudflare tunnel
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\keep-alive.ps1
$ErrorActionPreference = 'Continue'
$web   = Split-Path -Parent $PSScriptRoot
$logs  = Join-Path $web 'data\logs'
$clam  = Join-Path $env:USERPROFILE 'tools\clamav'
$cfExe = 'C:\Program Files (x86)\cloudflared\cloudflared.exe'
$env:Path = "C:\Program Files\nodejs;C:\Program Files (x86)\cloudflared;$env:Path"
New-Item -ItemType Directory -Force $logs | Out-Null

# One run at a time (a slow clamd start can outlast the 2-minute interval).
$mutex = New-Object System.Threading.Mutex($false, 'Global\TheReefKeepAlive')
if (-not $mutex.WaitOne(0)) { exit 0 }

function Write-Log($msg) {
  "$(Get-Date -Format s) $msg" | Out-File -Append -Encoding utf8 (Join-Path $logs 'keepalive.log')
}
$procs = Get-CimInstance Win32_Process -Property ProcessId, Name, CommandLine
function Test-Running($name, $pattern) {
  [bool]($procs | Where-Object { $_.Name -eq $name -and ($null -eq $pattern -or $_.CommandLine -like $pattern) })
}
function Test-Port($port) {
  [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}
function Start-Hidden($cmd, $dir) {
  Start-Process -FilePath cmd.exe -ArgumentList "/c $cmd" -WorkingDirectory $dir -WindowStyle Hidden
}

try {
  # 1. ClamAV. The scanner refuses to pass builds without it, so it comes first.
  if (-not (Test-Running 'clamd.exe' $null)) {
    Write-Log 'starting clamd'
    Start-Process -FilePath "$clam\clamd.exe" -ArgumentList "--config-file=`"$clam\clamd.conf`"" -WorkingDirectory $clam -WindowStyle Hidden
  }
  if (-not (Test-Running 'freshclam.exe' $null)) {
    Write-Log 'starting freshclam updater'
    Start-Process -FilePath "$clam\freshclam.exe" -ArgumentList "--daemon --config-file=`"$clam\freshclam.conf`"" -WorkingDirectory $clam -WindowStyle Hidden
  }
  # Loading 3M+ signatures takes a while; wait up to 3 minutes for clamd to listen.
  $deadline = (Get-Date).AddMinutes(3)
  while (-not (Test-Port 3310) -and (Get-Date) -lt $deadline) { Start-Sleep -Seconds 3 }
  if (-not (Test-Port 3310)) { Write-Log 'clamd not listening yet; scanner start deferred' }

  # 2. Scanner worker (only once clamd is up, so nothing gets scanned without it).
  if ((Test-Port 3310) -and -not (Test-Running 'node.exe' '*scanner/worker.ts*')) {
    Write-Log 'starting scanner'
    Start-Hidden "set NODE_ENV=production&& set SCAN_ALLOW_MISSING_ENGINES=false&& npx tsx scanner/worker.ts >> `"$logs\scanner.log`" 2>&1" $web
  }

  # 3. Web server.
  if (-not (Test-Port 3000)) {
    Write-Log 'starting web server'
    Start-Hidden "npx next start -p 3000 >> `"$logs\server.log`" 2>&1" $web
  }

  # 4. Cloudflare tunnel (thereef.games -> localhost:3000).
  if (-not (Test-Running 'cloudflared.exe' '*tunnel run the-reef*')) {
    Write-Log 'starting cloudflare tunnel'
    Start-Hidden "`"$cfExe`" tunnel run the-reef >> `"$logs\tunnel.log`" 2>&1" $web
  }
} finally {
  $mutex.ReleaseMutex()
}
