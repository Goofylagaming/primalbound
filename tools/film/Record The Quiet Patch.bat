@echo off
rem Double-click to record "The Quiet Patch" in 16:9 and 9:16.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0record_film.ps1" -Film the_quiet_patch
pause
