param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
& (Join-Path $PSScriptRoot "run_tests.ps1") -Godot $Godot
python (Join-Path $PSScriptRoot "package_m8.py") --godot $Godot
if ($LASTEXITCODE -ne 0) { throw "Windows export failed." }
