param(
    [string]$Godot = "godot"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BuildDirectory = Join-Path $ProjectRoot "build"
$Output = Join-Path $BuildDirectory "PrimalboundWorld.exe"

New-Item -ItemType Directory -Force -Path $BuildDirectory | Out-Null
Push-Location $ProjectRoot
try {
    & $Godot --headless --path . --export-release "Windows Desktop" $Output
    if ($LASTEXITCODE -ne 0) { throw "Windows export failed with exit code $LASTEXITCODE" }
    Write-Host "Windows build created at $Output"
} finally {
    Pop-Location
}
