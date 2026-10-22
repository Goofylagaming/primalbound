param([string]$Godot = "godot")
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
function Invoke-GodotCheck([string[]]$Arguments, [string]$RequiredText = "") {
    $output = & $Godot @Arguments 2>&1
    $code = $LASTEXITCODE
    $text = $output -join "`n"
    Write-Host $text
    if ($code -ne 0 -or $text -match 'SCRIPT ERROR:|ERROR:|FAIL:') {
        throw "Godot verification failed (exit $code)."
    }
    if ($RequiredText -and $text -notmatch [regex]::Escape($RequiredText)) {
        throw "Godot did not report completion: $RequiredText"
    }
}
Push-Location $ProjectRoot
try {
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--editor", "--quit")
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--fixed-fps", "60", "--", "--self-test") -RequiredText "[Primalbound World] PASS:"
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--", "--verify-persistence") -RequiredText "[Primalbound World] PERSISTENCE PASS:"
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--fixed-fps", "60", "--", "--presentation-test") -RequiredText "[Primalbound World] PRESENTATION PASS:"
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--fixed-fps", "60", "--", "--sanctuary-test") -RequiredText "[Primalbound World] SANCTUARY PASS:"
    Invoke-GodotCheck -Arguments @("--headless", "--path", ".", "--", "--sanctuary-reload") -RequiredText "[Primalbound World] SANCTUARY PERSISTENCE PASS:"
} finally {
    Pop-Location
}
