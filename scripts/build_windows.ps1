param([string]$Godot = "godot", [string]$Templates = "")
$ErrorActionPreference = "Stop"
& (Join-Path $PSScriptRoot "run_tests.ps1") -Godot $Godot
$packageArgs = @((Join-Path $PSScriptRoot "package_m16.py"), '--godot', $Godot)
if ($Templates) { $packageArgs += @('--templates', $Templates) }
python @packageArgs
if ($LASTEXITCODE -ne 0) { throw "Windows export failed." }
$game = Join-Path (Split-Path $PSScriptRoot) 'build/PrimalboundWorld.exe'
python (Join-Path $PSScriptRoot 'verify_m16.py') --packaged --godot $game
if ($LASTEXITCODE -ne 0) { throw 'Packaged Windows verification failed.' }
python (Join-Path $PSScriptRoot 'package_m16.py') --finalize
if ($LASTEXITCODE -ne 0) { throw 'Final packaging failed.' }
