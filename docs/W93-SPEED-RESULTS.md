# W93 speed fixes: results

Measured 25 December 2026, before (`9658952`, W92) and after, on a desktop PC emulating 4G with a 4x slower CPU at 375x812, using a mid-game save. Median of 3 runs. A real phone has not been tested.

| First visit | Before | After |
| --- | ---: | ---: |
| Fight button usable | 1.67 s | 1.16 s |
| Map pictures loaded | 3.29 s | 1.53 s |
| Downloaded | 1.60 MB | 0.40 MB |

Repeat visits within the hour were already quick and did not change (about 0.8 s).

## What changed

- The 51 PNG pictures the game uses now have WebP copies at the same pixel size, quality 82: 74.4 MB became 3.1 MB. The PNG files stay in place so a tab opened before the update keeps its pictures.
- `server/static-cache.mjs`: build files with a hash in their name are kept for a year. Pictures are kept for a week, then checked with an ETag. Pages are always checked.
- The Google Fonts link moved from the stylesheet to the page head, so it no longer waits for the stylesheet.

## Not done

- Hosting the fonts with the game.
- Smaller portrait copies for lists, to cut picture memory.
- A real phone test, the live CDN's own caching rules, and the restore rehearsal.
