param([string]$UserLibrary = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Ableton\User Library'))
$ErrorActionPreference = 'Stop'
$commit = '0ca68214bd62c9b5cb641ca34006cfd70ba94430'
$expectedHash = '3061a2dca3baba24aaf1ac459ca5c4787c1c96a24302cbd3cf6170996c82ad88'
$target = Join-Path $UserLibrary 'Remote Scripts\AbletonOSC'
if (Test-Path -LiteralPath $target) { throw "An AbletonOSC folder already exists: $target. No files were changed." }
if (!(Test-Path -LiteralPath $UserLibrary -PathType Container)) { throw "User Library not found. Pass its actual location with -UserLibrary." }
$stage = Join-Path ([IO.Path]::GetTempPath()) ('fly-producer-osc-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
$zip = Join-Path $stage 'AbletonOSC.zip'
Invoke-WebRequest -Uri "https://codeload.github.com/ideoforms/AbletonOSC/zip/$commit" -OutFile $zip
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expectedHash) { throw 'Download hash mismatch; nothing installed.' }
Expand-Archive -LiteralPath $zip -DestinationPath $stage
$source = Join-Path $stage "AbletonOSC-$commit"
$serverPath = Join-Path $source 'abletonosc\osc_server.py'
$before = [IO.File]::ReadAllText($serverPath)
$after = $before.Replace('0.0.0.0', '127.0.0.1')
if ($before -eq $after) { throw 'Expected bind address not found; review source before installing.' }
[IO.File]::WriteAllText($serverPath, $after, [Text.UTF8Encoding]::new($false))
New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
Copy-Item -LiteralPath $source -Destination $target -Recurse
Write-Output "Installed: $target"
Write-Output 'Restart Live, then Settings > Tempo & MIDI > Control Surface > AbletonOSC. Input/Output: None.'
Write-Output "Verified download retained for inspection at: $stage"
