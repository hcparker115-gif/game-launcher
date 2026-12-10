/*
  The Reef YARA rules. Add community rule packs with include, e.g.
    include "community/malware_index.yar"
  (https://github.com/Yara-Rules/rules or YARA Forge are good sources.)
  Every rule should set meta severity = "MALICIOUS" | "POLICY" | "WARN" | "INFO".
*/

rule EICAR_Test_File
{
  meta:
    description = "EICAR antivirus test file"
    severity = "MALICIOUS"
  strings:
    $eicar = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
  condition:
    $eicar
}

rule Discord_Token_Grabber
{
  meta:
    description = "Reads Discord local token storage and sends it somewhere"
    severity = "MALICIOUS"
  strings:
    $p1 = "Local Storage\\leveldb" ascii wide nocase
    $p2 = "Local Storage/leveldb" ascii wide nocase
    $d  = "discord" ascii wide nocase
    $enc = "dQw4w9WgXcQ:" ascii wide
    $x1 = "api/webhooks" ascii wide
    $x2 = "api.telegram.org" ascii wide
  condition:
    ($p1 or $p2) and $d and ($enc or any of ($x*))
}

rule Browser_Credential_Stealer
{
  meta:
    description = "Reads Chromium saved logins and the master key"
    severity = "MALICIOUS"
  strings:
    $a = "Login Data" ascii wide
    $b = "Local State" ascii wide
    $c = "encrypted_key" ascii wide
    $d = "CryptUnprotectData" ascii wide
  condition:
    3 of them
}

rule Crypto_Miner
{
  meta:
    description = "Cryptocurrency mining software"
    severity = "MALICIOUS"
  strings:
    $s1 = "stratum+tcp://" ascii wide nocase
    $s2 = "stratum+ssl://" ascii wide nocase
    $s3 = "xmrig" ascii wide nocase
    $s4 = "--donate-level" ascii wide
    $s5 = "cryptonight" ascii wide nocase
  condition:
    2 of them
}

rule PowerShell_Download_Cradle
{
  meta:
    description = "PowerShell that downloads and runs code"
    severity = "MALICIOUS"
  strings:
    $iex = /IEX\s*\(\s*New-Object\s+(System\.)?Net\.WebClient/ nocase ascii wide
    $ds  = /DownloadString\(.{1,200}\)\s*\|\s*(IEX|Invoke-Expression)/ nocase ascii wide
    $enc = /powershell(\.exe)?\s.{0,80}-(enc|encodedcommand)\s+[A-Za-z0-9+\/=]{40,}/ nocase ascii wide
  condition:
    any of them
}

rule Defender_Tampering
{
  meta:
    description = "Disables Windows Defender or adds exclusions"
    severity = "MALICIOUS"
  strings:
    $a = /Set-MpPreference\s+.{0,40}-Disable/ nocase ascii wide
    $b = /Add-MpPreference\s+.{0,40}-Exclusion/ nocase ascii wide
    $c = "DisableAntiSpyware" ascii wide nocase
  condition:
    any of them
}

rule Suspicious_Process_Injection_APIs
{
  meta:
    description = "Imports the classic remote process injection API set"
    severity = "WARN"
  strings:
    $a = "VirtualAllocEx" ascii wide
    $b = "WriteProcessMemory" ascii wide
    $c = "CreateRemoteThread" ascii wide
    $d = "NtUnmapViewOfSection" ascii wide
  condition:
    uint16(0) == 0x5A4D and 3 of them
}

rule Discord_Webhook_Hardcoded
{
  meta:
    description = "Hardcoded Discord webhook (common exfiltration channel)"
    severity = "WARN"
  strings:
    $w = /discord(app)?\.com\/api\/webhooks\/[0-9]{16,20}\// ascii wide nocase
  condition:
    $w
}
