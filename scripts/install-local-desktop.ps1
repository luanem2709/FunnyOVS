$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source
if ((Get-Item -LiteralPath $node).VersionInfo.FileMajorPart -ne 24) { throw 'Install Node.js 24 first.' }
$repo = Split-Path $PSScriptRoot
if ((Split-Path $repo -Leaf) -ne 'FunnyOVS') { throw 'The repository folder must be named FunnyOVS.' }
$local = Join-Path (Split-Path $repo) 'FunnyOVS-Local'
$target = Join-Path $local 'App'
$exe = Join-Path $target 'FunnyOVS.exe'
$runtime = Join-Path $repo 'node_modules\electron\dist'
if (!(Test-Path "$runtime\electron.exe") -or !(Test-Path "$repo\dist\office-3d\index.html")) { throw 'Install Electron and run npm run build first.' }
if (Get-Process FunnyOVS -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }) { throw 'Quit FunnyOVS from the tray before upgrading.' }
if ((Test-Path $target) -and !(Test-Path "$target\resources\app\local-edition")) { throw 'Destination is already in use.' }
$bundle = Join-Path $target 'resources\app'
New-Item -ItemType Directory -Path "$bundle\assets","$local\desktop-profile" -Force | Out-Null
New-Item -ItemType File -Path "$bundle\local-edition" -Force | Out-Null
Get-ChildItem $runtime -Exclude 'electron.exe' | Copy-Item -Destination $target -Recurse -Force
Copy-Item "$runtime\electron.exe" $exe -Force
Copy-Item "$repo\electron\main.cjs","$repo\electron\preload.cjs" $bundle -Force
Copy-Item "$repo\assets\icon.png","$repo\assets\icon.ico" "$bundle\assets" -Force
$version = (Get-Content "$repo\package.json" -Raw | ConvertFrom-Json).version
@{ name='funnyovs-local'; productName='FunnyOVS'; main='main.cjs'; version=$version } | ConvertTo-Json | Set-Content "$bundle\package.json" -Encoding Ascii
$node | Set-Content "$local\node-path.txt" -Encoding UTF8
'@echo off','start "" "%~dp0App\FunnyOVS.exe"' | Set-Content "$local\Start.cmd" -Encoding Ascii
'@echo off','start "" "%~dp0App\FunnyOVS.exe" --quit' | Set-Content "$local\Stop.cmd" -Encoding Ascii
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'FunnyOVS Local.lnk'))
$link.TargetPath = $exe
$link.WorkingDirectory = $target
$link.IconLocation = "$bundle\assets\icon.ico"
$link.Save()
Write-Output $exe
