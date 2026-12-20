param([switch]$Stop, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot
$homeDir = Join-Path (Split-Path $repo) 'FunnyOVS-Local'
$runtime = Join-Path $homeDir 'runtime\llama-server.exe'
$desktop = Join-Path $homeDir 'App\FunnyOVS.exe'
if (!$NoBrowser -and !$Stop) {
  if (!(Test-Path $desktop)) { throw 'Run scripts/install-local-desktop.ps1 first.' }
  Start-Process -FilePath $desktop -WorkingDirectory (Split-Path $desktop)
  return
}
$url = 'http://127.0.0.1:8788/office-3d/?tab=ai'
function Find-OfficeProcess($name) {
  $file = "$homeDir\$name.pid"
  if (!(Test-Path $file)) { return }
  $record = Get-Content $file -Raw | ConvertFrom-Json
  $p = Get-Process -Id $record.id -ErrorAction SilentlyContinue
  if ($p -and $p.Path -eq $record.path -and "$($p.StartTime.Ticks)" -eq $record.started) { return $p }
}
function Start-OfficeProcess($name, $exe, $dir, $arguments) {
  if (Find-OfficeProcess $name) { return }
  $p = Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $dir -WindowStyle Hidden -PassThru -RedirectStandardOutput "$homeDir\$name.log" -RedirectStandardError "$homeDir\$name.err.log"
  try {
    @{id=$p.Id; path=$exe; started="$($p.StartTime.Ticks)"} | ConvertTo-Json | Set-Content "$homeDir\$name.pid"
    return $p
  } catch {
    if (!$p.HasExited) { Stop-Process -InputObject $p -ErrorAction SilentlyContinue }
    throw
  }
}
if ($Stop) {
  foreach ($name in 'office','llama') {
    $p = Find-OfficeProcess $name
    if ($p) { Stop-Process -InputObject $p }
  }
  return
}
function Test-OfficeNode($exe) {
  if (!$exe -or !(Test-Path -LiteralPath $exe -PathType Leaf)) { return $false }
  # better-sqlite3 is built for the Node 24 ABI.
  return (Get-Item -LiteralPath $exe).VersionInfo.FileMajorPart -eq 24
}
function Find-OfficeNode {
  $cached = Join-Path $homeDir 'node-path.txt'
  $exe = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
  if (Test-OfficeNode $exe) { return $exe }
  if (Test-Path -LiteralPath $cached) {
    $exe = ([string](Get-Content -LiteralPath $cached -Raw -Encoding UTF8)).Trim()
    if (Test-OfficeNode $exe) { return $exe }
  }
  # An update can replace the versioned WindowsApps directory overnight.
  if (Get-Command Get-AppxPackage -ErrorAction SilentlyContinue) {
    $packages = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue |
      Where-Object { $_.PublisherId -eq '3k8sg7r9htsxt' } | Sort-Object Version -Descending
    foreach ($package in $packages) {
      $exe = Join-Path $package.InstallLocation 'dependencies\node\bin\node.exe'
      if (Test-OfficeNode $exe) {
        Set-Content -LiteralPath $cached -Value $exe -Encoding UTF8
        return $exe
      }
    }
  }
  throw 'Install Node.js 24 first.'
}
$node = Find-OfficeNode
$env:OFFICE_HOME = "$homeDir\office"
$env:OFFICE_DATA_DIR = "$homeDir\office\.data"
$env:OFFICE_LOCAL_ONLY = '1'
$env:OFFICE_CLIENT_DIST = "$repo\dist"
$env:PORT = '8788'
# Only roll back processes created by this launch.
$llama = $null
$office = $null
try {
  $llama = Start-OfficeProcess 'llama' $runtime $homeDir '-m Qwen3-4B-Q4_K_M.gguf --alias Qwen3-4B --host 127.0.0.1 --port 8174 --offline --no-ui --no-agent --cors-origins http://127.0.0.1:8788 --cache-ram 128 --sleep-idle-seconds 120 --reasoning off -c 8192 -np 1 -ngl 99'
  $office = Start-OfficeProcess 'office' $node $repo '--import tsx src/server/main.ts'
  for ($i=0; $i -lt 90; $i++) {
    Start-Sleep 1
    if (!(Find-OfficeProcess 'office') -or !(Find-OfficeProcess 'llama')) { throw "See *.err.log in $homeDir" }
    try {
      $status = Invoke-RestMethod 'http://127.0.0.1:8788/api/ai/status?refresh=1' -TimeoutSec 3
      if ($status.providers[0].id -eq 'llamacpp' -and $status.anyReady) {
        Write-Output $url
        return
      }
    } catch { continue }
  }
  throw "Qwen unavailable. See logs in $homeDir"
} catch {
  foreach ($started in $office, $llama) {
    if ($started -and !$started.HasExited) { Stop-Process -InputObject $started -ErrorAction SilentlyContinue }
  }
  throw
}
