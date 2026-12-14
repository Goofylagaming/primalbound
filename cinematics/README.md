# Primalbound short films (in-engine)

Each film is a scene in this folder that plays itself from start to finish and
closes. Godot's Movie Maker mode records it frame by frame, so the result is
smooth even on a slow PC and identical every time.

## Record a film (Windows)

Double-click `tools/film/Record The Quiet Patch.bat`. It records two versions:

- `the_quiet_patch_16x9` for YouTube (1920 x 1080)
- `the_quiet_patch_9x16` for Shorts, TikTok and Reels (1080 x 1920)

They are saved in `Videos\Primalbound Films`. If ffmpeg is installed you also
get .mp4 copies; otherwise import the .avi files into any editor (CapCut,
Shotcut, DaVinci Resolve) and export from there.

## Preview without recording

Open the project in Godot, open `cinematics/the_quiet_patch/the_quiet_patch.tscn`
and press F6. Add `-- --vertical` to the run arguments for the 9:16 framing, or
`-- --start=45` to jump ahead.

## What's shared

- `shared/film_director.gd` - clock, camera moves, subtitles, title cards, fades, sound cues
- `shared/hollowing.gd` - the Hollowed look (bone-white hide, moss eyes, violet Crowned eyes)
- `shared/meadow_set.gd` - Fernreach meadow set built from the game's own scenery pieces
- `shared/survey_map.gd` - hand-drawn survey sheets for map inserts

Sound effects in `assets/film/sfx` were generated for this project
(`tools/film/make_sounds.py`) and are original.

## Films

| Film | Scene | Status |
| --- | --- | --- |
| 2. The Quiet Patch | `the_quiet_patch/the_quiet_patch.tscn` | First cut |
