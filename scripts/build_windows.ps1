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
    Copy-Item docs/PLAYTEST_M5.md build/PLAYTEST.txt -Force
    Copy-Item docs/ASSET_CREDITS.md build/ASSET_CREDITS.txt -Force
    Copy-Item assets/models/KAYKIT_LICENSE.txt build/KAYKIT_LICENSE.txt -Force
    Copy-Item assets/models/License.txt build/QUATERNIUS_LICENSE.txt -Force
    Copy-Item assets/kaykit_dungeon/LICENSE.txt build/KAYKIT_DUNGEON_LICENSE.txt -Force
    $hash = (Get-FileHash build/PrimalboundWorld.exe -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  PrimalboundWorld.exe" | Set-Content build/SHA256SUMS.txt
    Compress-Archive -Path build/PrimalboundWorld.exe,build/PLAYTEST.txt,build/THIRD_PARTY_NOTICES.txt,build/SHA256SUMS.txt,build/ASSET_CREDITS.txt,build/KAYKIT_LICENSE.txt,build/QUATERNIUS_LICENSE.txt,build/KAYKIT_DUNGEON_LICENSE.txt -DestinationPath build/PrimalboundWorld-Windows-M5.zip -Force
    Write-Host "Created build/PrimalboundWorld-Windows-M5.zip"
} finally {
    Pop-Location
}
