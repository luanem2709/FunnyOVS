# Install the pinned official Windows x64 release outside the repository.
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot)
$dir = Join-Path $root 'FunnyOVS-Local\jcode'
$exe = Join-Path $dir 'jcode.exe'
$expected = '16091b763f3cfd738afcecaa31814f01cd69cf38e64b39864cf1d27f96b26ad1'
if (Test-Path $exe) {
  if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne $expected) {
    throw 'Unexpected JCode binary. Move it aside before installing v1.9.0.'
  }
  Write-Output 'Verified JCode v1.9.0'
  return
}
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$temp = Join-Path $dir ([System.IO.Path]::GetRandomFileName())
try {
  Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/1jehuang/jcode/releases/download/v1.9.0/jcode-windows-x86_64.exe' -OutFile $temp
  if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $expected) { throw 'SHA256 mismatch' }
  Move-Item -LiteralPath $temp -Destination $exe
} finally {
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
}
