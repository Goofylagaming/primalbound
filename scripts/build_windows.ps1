param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BuildDirectory = Join-Path $ProjectRoot "build"
New-Item -ItemType Directory -Force -Path $BuildDirectory | Out-Null
Push-Location $ProjectRoot
try {
    & (Join-Path $PSScriptRoot "run_tests.ps1") -Godot $Godot
    & $Godot --headless --path . --script res://tests/write_notices.gd
    if ($LASTEXITCODE -ne 0) { throw "Engine notice generation failed." }
    $output = & $Godot --headless --path . --export-release "Windows Desktop" build/PrimalboundWorld.exe 2>&1
    $code = $LASTEXITCODE
    $text = $output -join "`n"
    Write-Host $text
    if ($code -ne 0 -or $text -match 'SCRIPT ERROR:|ERROR:') { throw "Windows export failed." }
    Copy-Item docs/PLAYTEST_M2.md build/PLAYTEST.txt -Force
    $hash = (Get-FileHash build/PrimalboundWorld.exe -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  PrimalboundWorld.exe" | Set-Content build/SHA256SUMS.txt
    Compress-Archive -Path build/PrimalboundWorld.exe,build/PLAYTEST.txt,build/THIRD_PARTY_NOTICES.txt,build/SHA256SUMS.txt -DestinationPath build/PrimalboundWorld-Windows-M2.zip -Force
    Write-Host "Created build/PrimalboundWorld-Windows-M2.zip"
} finally {
    Pop-Location
}
