# W86 — Desktop shell audit and Windows packaging plan

Status: merged in PR #180. This note does not deploy, publish a release, or change the live desktop updater. Browser play stays at [https://primalboundgame.com/web/](https://primalboundgame.com/web/). The shell follows the current save format (**37**) and does not bump it.

## What exists

Primalbound Web on this branch is the Vite game in `web/`. `web/vite.config.js` builds one browser entry (`index.html` → `src/main.jsx`) with `base: "./"`. The public play address is `https://primalboundgame.com/web/`. Account calls follow that mount through `gameApiPath`. There is no Electron, Tauri or native launcher in this branch.

The unified Windows menu lives on the World lines, not in this Web tree.

| Location | What it is | Web entry |
|---|---|---|
| `ai/primalbound-world-m36-7` tip `0e40da5` (10 November 2026) | Current World source. `launcher/primalbound_launcher.cpp` is a World-only Win32 menu: Play World, Check for Updates, Play Current Version, Patch Notes, Exit. | No Play Web button and no WebView2. |
| Commit `75dccda` (6 November 2026), on that same World line | “Combine PB-S01 World launcher with M36.7 expedition and creature updates.” Replaced the WebView2 menu with the shorter World menu (about 415 lines removed from the C++ file). | Play Web removed from the native source that later World packaging uses. |
| `feature/pb-u01-windows-acceptance-20261103` tip `f35f1b7` (5 November 2026) | Private PB-U01 candidate. `launcher/primalbound_launcher.cpp` is the Win32 WebView2 menu. | Play Web loads `https://primalbound-cloud-preview.onrender.com/`. |
| `docs/PB_U01_UNIFIED_LAUNCHER.md` on the World line | Design note for that WebView2 menu. It is still present after `75dccda`, so the note and the native source disagree. | Describes embedded Web, browser fallback, and separate saves. |
| `scripts/launcher/launcher.gd` and `scripts/launcher/update_catalog.gd` on the World line | In-engine optional updater. Players can stay on the installed version. Updates are SHA-256 checked, staged, and applied after the game exits, with rollback. | Not part of this Web branch. Left unchanged. |

The PB-U01 menu that is worth reusing does the following:

- **Play Idle RPG / Web** opens an Edge WebView2 view. Returning to the menu hides that view and keeps the session. Reload is a separate action.
- **Open in Browser** and, when the WebView2 runtime is missing, **Get WebView2 Runtime**. The runtime is not downloaded or installed automatically.
- WebView2 profile: `%LOCALAPPDATA%\HollowValleyStudios\PrimalboundWebView2`. That profile is separate from Godot `user://` World saves and from a normal Chrome or Edge profile.
- No `AddHostObjectToScript` bridge. Remote pages do not get a native disk or save API. DevTools are off.
- Navigation stays on HTTPS `primalboundgame.com`, `www.primalboundgame.com`, `primalbound-cloud-preview.onrender.com`, `steamcommunity.com` and `login.steampowered.com`, plus `about:blank`. Userinfo, HTTP, file URLs and lookalike hosts are rejected. A user-chosen other HTTPS link opens outside the shell.
- **Enter World** starts `PrimalboundWorld.exe` and restores the menu when that process exits. The launcher does not write World saves.
- **Check World Updates** starts World with the launcher flag and then exits, because the verified post-exit updater may replace `PrimalboundLauncher.exe`.

Two gaps in that candidate matter before anyone ships a binary:

1. Its Play Web address is still the 2 November 2026 Render preview. The PB-U01 note says the branded `/web/` path was a marketing gateway then, and that the launcher must not move until `/web/` is shown to be the game with the same-origin account API. Later Web release notes record the game at `https://primalboundgame.com/web/` (see `docs/WEB_W40_4_RELEASE.md`). This draft does not retarget a published launcher.
2. The candidate starts World with `--play`. The current M36.7 menu starts World with `-- --play` and opens the updater with `-- --launcher`. Godot only treats arguments after `--` as user arguments, and `scripts/bootstrap.gd` reads `OS.get_cmdline_user_args()`. `--play` loads the game scene. Any other user argument, including `--launcher`, falls through to the updater scene. A restored Play Web button needs to keep the current `-- --play` and `-- --launcher` hand-off. Copying the acceptance candidate’s single-dash form could change updater behaviour for existing players, so this draft does not do that.

World and Web saves are already separate. Web uses browser storage and the account cloud API. World uses its own Godot campaign files. Nothing in this milestone joins them. Cross-device conflict handling remains W88. Steam achievements, identity and the adapter remain W89. The October 2026 Steam sketch (Windows first, a Coming Soon page, and the US$100 Steam Direct fee per game) is recorded here only as a later decision. This draft does not create a Steam app, pay a fee, or add Steamworks.

## What is reused

- The PB-U01 WebView2 menu is the desktop host. Electron and Tauri are rejected so Web does not gain a second runtime and a second update channel.
- Play Web and Open in Browser both use `https://primalboundgame.com/web/`, which is the same Vite build players already open in a browser.
- The shell package does not copy `dist/assets`. The existing bundle budget still expects exactly one browser entry.
- The WebView2 profile directory name stays `HollowValleyStudios\PrimalboundWebView2`, so a later binary does not orphan a profile the candidate already defined.
- The shell follows the current save format and does not bump it. Save encoding and the World updater are not edited by the shell.

## What this draft adds

- `web/src/desktopShell.js` — host, address, trust and refusal contract. The game entry does not import it, so the browser bundle is unchanged.
- `web/scripts/package-desktop-shell.mjs` — after the normal Vite build, writes `web/desktop-shell/out/shell-manifest.json` and a short `PLAY.txt`. The folder is gitignored. It contains no game JavaScript.
- `web/tests/desktopShell.test.mjs` — same address for browser and shell, launcher trust rules, the current save format, one Vite entry, and no copied assets.
- `.github/workflows/primalbound-web-w86-desktop-shell.yml` — focused acceptance on `feature/web-w86-*`. The existing `feature/web-*` workflow still runs the full Web build and server tests.
- `docs/W86-PATCH-NOTES-DRAFT.md` — player-facing draft. `web/update-notes.json` is intentionally untouched because this change does not alter the gameplay manifest and is not a release.

`npm run build` packages the shell descriptor only after tests, Vite, the bundle budget and the existing release-note fingerprint check. The fingerprint check still refuses a gameplay change that has no reviewed notes.

## Windows-first packaging plan

Ship Web inside the existing launcher, not inside a new wrapper.

1. Keep publishing the browser game at `https://primalboundgame.com/web/` from the normal Web release path. Desktop play loads that address.
2. On a future World packaging branch, restore the PB-U01 WebView2 menu as `PrimalboundLauncher.exe` in the same flat ZIP allowlist. Do not add Web assets to that ZIP. Do not change `update_catalog.gd`, `update.json`, or the rule that players can keep their current version.
3. Point Play Web and Open in Browser at `https://primalboundgame.com/web/` only after a Windows WebView2 smoke shows that this URL serves the game and the same-origin account API. Until that smoke passes, leave the published launcher binary as it is.
4. Keep World hand-off as `-- --play` and update hand-off as `-- --launcher`, matching the current M36.7 menu and `bootstrap.gd`.
5. Keep the isolated WebView2 profile, the missing-runtime button, and the rule that the shell exits before the updater may replace `PrimalboundLauncher.exe`.
6. Leave Steam, offline bundling and cross-device saves out of the package. Offline Web remains a connection failure with the browser fallback. A local offline copy belongs with the W90 demo, not this shell.

The shell manifest records those choices: host `pb-u01-webview2`, `embeddedGameAssets: false`, `updaterInvoked: false`, `steamIntegrated: false`, `worldSaveAccess: false`, `saveFormatBumped: false`.

## Read-only check of the public play address — 26 November 2026

A GET of `https://primalboundgame.com/web/` returned HTTP 200 with `x-primalbound-gateway: production-web-v1` and the game document titled “Primalbound | Rise of the Ancients”. The document includes `<base href="/web/">` and the same entry files as this branch’s Vite build at the time of the check (`assets/index-xEpuwRzt.js` and `assets/index-Dhk99-Dw.css`). The response also sends `frame-ancestors 'none'`, `x-frame-options: DENY` and `connect-src 'self'`.

That check was not a login, a save, or a WebView2 session. It does show that the public address is the game, that an iframe wrapper would be refused, and that account calls on that page stay on `primalboundgame.com`. WebView2 opens the address as a top-level document, which is the same class of load as a browser tab. The old Render preview is a different origin, so it is the wrong target for this same-origin API. The shell entry is therefore the public address. The preview host remains on the trusted-host list only so a later menu can still recognise it.

## Verification

Focused tests cover the shell contract, `gameLocation` mount behaviour, and save encoding. On the W86 branch that record used format 36: `npm test` in `web/` passed 1,839 tests and `npm test` in `server/` passed 268 tests. The combined tree follows format 37; the shell reads that version and does not bump it. The Vite build kept the committed gameplay fingerprint `facc1ce3ac271addb3fa7bdbc769fb9a0822e419307eb8ea63c8552857cab152`, and the shell packager wrote a descriptor with no copied game files. The full `feature/web-*` workflow still runs that Web build plus the server tests. `npm run build` now writes the shell descriptor after the existing fingerprint check.

Desktop, mobile and narrow acceptance in this draft means all three surfaces resolve to the same `index.html`, the same public URL, and the existing viewport meta tag (`width=device-width`). There is no shell-only stylesheet. A real Windows WebView2 session and a device pass were not run here.

## Unverified, and decisions for Josh

- This environment did not compile the WebView2 launcher, run it on Windows 10 or 11, or sign in. Cookie persistence, pop-up sign-in and Steam OpenID remain manual gates from the PB-U01 note.
- This draft did not fetch or change production, Render, the updater feed, or a published ZIP.
- Please confirm that the next Windows menu should load `https://primalboundgame.com/web/`, which this package records. A read-only GET on 26 November 2026 showed that address serving the current game. WebView2 sign-in is still unproven. The old preview URL stays on the trusted-host list so a later menu can recognise it, and it is not the shell entry.
- Please confirm whether the next verified World package should restore the PB-U01 menu under the existing `PrimalboundLauncher.exe` name. That binary must not be attached to the live updater until a full Windows package is verified. The `-- --play` / `-- --launcher` form should be kept.
- Please confirm the WebView2 profile may stay under `HollowValleyStudios`. Renaming it would look like a new empty profile to anyone who already ran the private candidate.
- Steam Direct (Windows first, Coming Soon page, US$100 fee per game) waits for W89. This draft does not authorise the fee or a store page.
- W88 still owns cross-device saves. This shell does not merge Web and World progress.
- Reconciled with W85: the save format is 37. The shell reads that version and still does not bump it.
