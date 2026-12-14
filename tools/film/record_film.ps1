# Records a Primalbound short film with Godot's Movie Maker mode.
# Makes a 16:9 version (YouTube) and a 9:16 version (Shorts/TikTok/Reels).
#
#   powershell -ExecutionPolicy Bypass -File tools\film\record_film.ps1 -Film the_quiet_patch
#
# Output: Videos\Primalbound Films\<film>_16x9.avi and <film>_9x16.avi
# (and .mp4 copies if ffmpeg is installed).
param(
    [string]$Film = "the_quiet_patch",
    [string]$Godot = "",
    [ValidateSet("both", "wide", "vertical")][string]$Format = "both",
    [int]$Fps = 30
)
$ErrorActionPreference = "Stop"
$project = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$scene = "res://cinematics/$Film/$Film.tscn"
if (-not (Test-Path (Join-Path $project "cinematics\$Film\$Film.tscn"))) {
    throw "No film called '$Film' in the cinematics folder."
}

if (-not $Godot) {
    $command = Get-Command godot -ErrorAction SilentlyContinue
    if ($command) { $Godot = $command.Source }
}
if (-not $Godot) {
    $places = @("$env:USERPROFILE\Downloads", "$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents",
                "$env:USERPROFILE\AppData\Local\Programs", "C:\Godot", "C:\Program Files")
    foreach ($place in $places) {
        if (-not (Test-Path $place)) { continue }
        $found = Get-ChildItem -Path $place -Recurse -Depth 4 -Filter "Godot_v4.7*win64*.exe" -ErrorAction SilentlyContinue |
            Sort-Object { $_.Name -notlike "*console*" } | Select-Object -First 1
        if ($found) { $Godot = $found.FullName; break }
    }
}
if (-not $Godot -or -not (Test-Path $Godot)) {
    throw "Couldn't find Godot 4.7. Run again with -Godot 'C:\path\to\Godot_v4.7.2-stable_win64_console.exe'"
}
Write-Host "Using Godot: $Godot"

# Import new sounds and scenes first (a plain run does not import).
Write-Host "Importing project files..."
& $Godot --headless --path "$project" --import | Out-Null

$outDir = Join-Path $env:USERPROFILE "Videos\Primalbound Films"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$override = Join-Path $project "override.cfg"

function Record([string]$label, [int]$width, [int]$height, [string[]]$extra) {
    $out = Join-Path $outDir "$($Film)_$label.avi"
    # Godot reads override.cfg for the window size Movie Maker records at.
    @("[display]", "", "window/size/window_width_override=$width", "window/size/window_height_override=$height") |
        Set-Content -Path $override -Encoding ASCII
    try {
        Write-Host "Recording $label ($width x $height). The film plays in a window; leave it until it closes."
        $arguments = @("--path", "$project", "--write-movie", "$out", "--fixed-fps", "$Fps", $scene, "--") + $extra
        & $Godot @arguments | Out-Host
    } finally {
        Remove-Item -Force $override -ErrorAction SilentlyContinue
    }
    if (Get-Command ffmpeg -ErrorAction SilentlyContinue) {
        $mp4 = [System.IO.Path]::ChangeExtension($out, ".mp4")
        & ffmpeg -y -loglevel error -i $out -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k $mp4
        Write-Host "Saved $mp4"
    }
    Write-Host "Saved $out"
}

if ($Format -in @("both", "wide")) { Record "16x9" 1920 1080 @() }
if ($Format -in @("both", "vertical")) { Record "9x16" 1080 1920 @("--vertical") }
Write-Host "Done. Your films are in $outDir"
