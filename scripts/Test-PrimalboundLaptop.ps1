<#
  Local diagnostic for a prospective Windows Unreal Engine build worker.
  Reads hardware and installed-tool availability; it installs nothing.
  No account names, serial numbers, IPs or credentials are collected.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Reports = Join-Path $Repo 'CIReports'
New-Item -ItemType Directory -Force -Path $Reports | Out-Null

$Computer = Get-CimInstance Win32_ComputerSystem
$CPU = Get-CimInstance Win32_Processor | Select-Object -First 1
$GPU = @(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name)
$OS = Get-CimInstance Win32_OperatingSystem
$Drives = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object {
    [pscustomobject]@{
        drive = $_.DeviceID
        freeGB = [math]::Round($_.FreeSpace / 1GB, 1)
        totalGB = [math]::Round($_.Size / 1GB, 1)
    }
})
$EngineRoots = @($env:UE_ROOT,'C:\Program Files\Epic Games\UE_5.8','D:\Epic Games\UE_5.8','D:\UnrealEngine\UE_5.8') | Where-Object { $_ }
$InstalledUE = @($EngineRoots | Where-Object { Test-Path (Join-Path $_ 'Engine\Build\BatchFiles\Build.bat') })
$GitFound = [bool](Get-Command git -ErrorAction SilentlyContinue)
$MemoryGB = [math]::Round($Computer.TotalPhysicalMemory / 1GB, 1)
$Status = if ($MemoryGB -ge 32) { 'Recommended memory available' } elseif ($MemoryGB -ge 16) { 'Usable for lighter builds; 32 GB preferred' } else { 'Below suggested memory for automation' }

$Report = [ordered]@{
    project = 'Primalbound'
    os = $OS.Caption
    cpu = $CPU.Name
    cores = $CPU.NumberOfCores
    memoryGB = $MemoryGB
    memoryAssessment = $Status
    graphics = $GPU
    storage = $Drives
    gitInstalled = $GitFound
    unrealEngine58Found = $InstalledUE.Count -gt 0
    enginePaths = $InstalledUE
}
($Report | ConvertTo-Json -Depth 6) | Set-Content -Path (Join-Path $Reports 'Primalbound-Laptop-Check.json') -Encoding utf8
$Report | Format-List | Out-String | Write-Host
Write-Host "Diagnostics saved. This report deliberately excludes user identifiers." -ForegroundColor Green
