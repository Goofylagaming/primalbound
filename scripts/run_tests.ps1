param(
    [string]$Godot = "godot"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

Push-Location $ProjectRoot
try {
    & $Godot --headless --path . --editor --quit
    if ($LASTEXITCODE -ne 0) { throw "Godot import check failed with exit code $LASTEXITCODE" }

    & $Godot --headless --path . --script res://tests/milestone_1_test.gd
    if ($LASTEXITCODE -ne 0) { throw "Milestone 1 test failed with exit code $LASTEXITCODE" }
} finally {
    Pop-Location
}
