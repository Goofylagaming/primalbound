<#
  Primalbound unattended Unreal build on a trusted Windows self-hosted runner.
  One-time prerequisites: UE 5.8, Visual Studio 2022 with C++ game development,
  Windows SDK, Git, and enough storage. UE_ROOT should point to Unreal's root.
#>
[CmdletBinding()]
param(
    [ValidateSet('Compile','Package')]
    [string]$Mode = 'Compile'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Uproject = Join-Path $Repo 'Primalbound.uproject'
$Reports = Join-Path $Repo 'CIReports'
New-Item -ItemType Directory -Force -Path $Reports | Out-Null

function Resolve-EngineRoot {
    if ($env:UE_ROOT -and (Test-Path (Join-Path $env:UE_ROOT 'Engine\Build\BatchFiles\Build.bat'))) {
        return $env:UE_ROOT
    }
    $Candidates = @(
        'C:\Program Files\Epic Games\UE_5.8',
        'D:\Epic Games\UE_5.8',
        'D:\UnrealEngine\UE_5.8',
        'C:\UnrealEngine\UE_5.8'
    )
    foreach ($Path in $Candidates) {
        if (Test-Path (Join-Path $Path 'Engine\Build\BatchFiles\Build.bat')) {
            return $Path
        }
    }
    throw "Could not find Unreal Engine 5.8. Set machine environment variable UE_ROOT to its install folder (e.g. C:\Program Files\Epic Games\UE_5.8)."
}

function Invoke-UnrealBatch {
    param([string]$Exe, [string[]]$Arguments)
    Write-Host "Launching: $Exe" -ForegroundColor Cyan
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Unreal build tool failed with exit code $LASTEXITCODE. See build log artifact."
    }
}

try {
    if (!(Test-Path $Uproject)) { throw "Missing Primalbound.uproject: $Uproject" }
    $Engine = Resolve-EngineRoot
    Write-Host "Primalbound build mode: $Mode"
    Write-Host "Project: $Uproject"
    Write-Host "Unreal Engine: $Engine"
    Write-Host ("Available disk space (GB): {0:N1}" -f ((Get-PSDrive -Name ([System.IO.Path]::GetPathRoot($Engine)).Substring(0,1)).Free / 1GB))

    # Reuses installed engine binaries. Does not rebuild the entire engine.
    Invoke-UnrealBatch -Exe (Join-Path $Engine 'Engine\Build\BatchFiles\Build.bat') -Arguments @(
        'PrimalboundEditor','Win64','Development',("-Project="+$Uproject),'-WaitMutex'
    )
    Write-Host "PrimalboundEditor Win64 Development: COMPILE SUCCEEDED" -ForegroundColor Green

    if ($Mode -eq 'Package') {
        $MapsPath = Join-Path $Repo 'Content'
        $Maps = @(Get-ChildItem -Path $MapsPath -Filter '*.umap' -Recurse -ErrorAction SilentlyContinue)
        if ($Maps.Count -lt 1) {
            throw "Packaging is blocked: no playable .umap level is committed yet. Compile mode is available."
        }
        $Archive = Join-Path $Repo 'Packaged'
        Invoke-UnrealBatch -Exe (Join-Path $Engine 'Engine\Build\BatchFiles\RunUAT.bat') -Arguments @(
            'BuildCookRun',("-project="+$Uproject),'-noP4','-platform=Win64','-clientconfig=Development',
            '-build','-cook','-stage','-pak','-package','-archive',("-archivedirectory="+$Archive),'-utf8output'
        )
        Write-Host "Primalbound Win64 package: SUCCEEDED" -ForegroundColor Green
    }
}
finally {
    $Log = Join-Path $env:LOCALAPPDATA 'UnrealBuildTool\Log.txt'
    if (Test-Path $Log) { Copy-Item $Log (Join-Path $Reports 'UnrealBuildTool-Log.txt') -Force }
    $ProjectLog = Join-Path $Repo 'Saved\Logs'
    if (Test-Path $ProjectLog) {
        Get-ChildItem -Path $ProjectLog -Filter '*.log' -File | Select-Object -First 10 | ForEach-Object {
            Copy-Item $_.FullName (Join-Path $Reports $_.Name) -Force
        }
    }
    Write-Host "Logs collected at $Reports"
}
