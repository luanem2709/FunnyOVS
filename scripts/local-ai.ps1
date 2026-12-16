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
  @{id=$p.Id; path=$exe; started="$($p.StartTime.Ticks)"} | ConvertTo-Json | Set-Content "$homeDir\$name.pid"
}
if ($Stop) {
  foreach ($name in 'office','llama') {
    $p = Find-OfficeProcess $name
    if ($p) { Stop-Process -InputObject $p }
  }
  return
}
$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (!$node -and (Test-Path "$homeDir\node-path.txt")) { $node = (Get-Content "$homeDir\node-path.txt" -Raw).Trim() }
if (!$node -or !(Test-Path $node)) { throw 'Install Node.js 24 first.' }
$env:OFFICE_HOME = "$homeDir\office"
$env:OFFICE_DATA_DIR = "$homeDir\office\.data"
$env:OFFICE_LOCAL_ONLY = '1'
$env:OFFICE_CLIENT_DIST = "$repo\dist"
$env:PORT = '8788'
Start-OfficeProcess 'llama' $runtime $homeDir '-m Qwen3-4B-Q4_K_M.gguf --alias Qwen3-4B --host 127.0.0.1 --port 8174 --offline --no-ui --no-agent --cors-origins http://127.0.0.1:8788 --cache-ram 128 --sleep-idle-seconds 120 --reasoning off -c 8192 -np 1 -ngl 99'
Start-OfficeProcess 'office' $node $repo '--import tsx src/server/main.ts'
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
