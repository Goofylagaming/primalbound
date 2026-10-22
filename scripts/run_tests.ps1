param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
python (Join-Path $PSScriptRoot "verify_m11.py") --godot $Godot
if ($LASTEXITCODE -ne 0) { throw "Verification failed." }
