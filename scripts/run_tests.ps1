param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
python (Join-Path $PSScriptRoot "verify_m9.py") --godot $Godot
if ($LASTEXITCODE -ne 0) { throw "Verification failed." }
