param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
python (Join-Path $PSScriptRoot "verify_m16.py") --godot $Godot
if ($LASTEXITCODE -ne 0) { throw "Verification failed." }
