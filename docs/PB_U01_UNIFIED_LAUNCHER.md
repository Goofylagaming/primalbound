# PB-U01 — Unified Primalbound Windows launcher (private candidate)

## Scope

The Windows distribution remains a **single verified ZIP** with the same flat filename
allowlist and the same PrimalboundWorld.exe / PrimalboundLauncher.exe names.
The old launcher is a native C bootstrap that opened Godot's updater. PB-U01
replaces **only the native bootstrap binary** with a C++ Win32 shell using the
Microsoft Edge WebView2 runtime. The Godot World game, the in-engine optional
updater and its backup/rollback process are not changed.

The private candidate is built from the M36.7 Godot source on the
feature/pb-u01-unified-launcher-20261102 branch. It is **not published** by
the candidate workflow, and it must not be presented as a production release
until the exact build passes source/Windows verification and a human smoke test.

## Player flow

1. Run PrimalboundLauncher.exe from an extracted complete Windows ZIP.
2. Choose **Play Idle RPG / Web**: load https://primalboundgame.com/web/
   inside the installed desktop app, in a WebView2 control using a persistent,
   per-Windows-user browser profile. Use **Back to Menu** to return; **Reload**
   refreshes the Web view. **Open in Browser** is the escape hatch if the
   WebView2 runtime is not installed or an external sign-in flow fails.
3. Choose **Enter World / Adventure**: launch the existing PrimalboundWorld.exe
   with the --play flag, hide the main menu while it runs and restore the menu
   after the World process closes. Use the existing in-game Save and Quit flow;
   launcher does not kill the game or write save data.
4. Choose **Check World Updates**: launch the existing Godot
   PrimalboundWorld.exe with the --launcher flag, then exit the native menu
   process **before** the verified updater may replace PrimalboundLauncher.exe.
   The existing opt-in Update & Play, Play Current Version, SHA-256 checks,
   staging, backup and rollback logic remain in charge.
5. **Patch Notes** opens the existing verified World releases page.

## Accounts and saves

- Existing World schema-330 local profiles and recovery history are unchanged;
  the native menu never writes into World campaign storage.
- WebView2 cookies and Web local browser storage are held in
  %LOCALAPPDATA%\HollowValleyStudios\PrimalboundWebView2; they are distinct
  from Godot World saves and from Chrome/Edge browser profiles.
- **One sign-in / cross-game cloud saves are not implemented here.** Web login
  may need to be repeated inside the embedded view, and Steam popup/OAuth
  flows require a Windows UI smoke test. Do not claim Web/World saves sync.
- No JavaScript-to-native host bridge or disk-access API is exposed to
  remote web content.

## Dependencies and future platforms

Build the native Win32 app using the pinned Microsoft.Web.WebView2 NuGet
SDK 1.0.4314.35. Link its WebView2LoaderStatic.lib into the native EXE so
the verified ZIP remains flat and no extra loader DLL is required. Players
still need the **Microsoft Edge WebView2 Runtime** installed on Windows.
The Godot World executable remains self-contained as before.

Steam should distribute the Windows package through Steam depots, with the
standalone SHA-256 updater disabled or adapted to Steam's update lifecycle
in that distribution. This branch is **not** Steamworks-integrated.

Android and iOS must use platform-specific WebViews and Godot exports; do
**not** attempt to run or embed the Windows executable on mobile. Reuse the
login and application routing contract, not the Win32 implementation.

## Verification gates

Automated Windows candidate CI:

- Run Python PB-U01 launcher regressions.
- Restore pinned WebView2 SDK and compile the C++ launcher
  into the same flat PrimalboundLauncher.exe filename.
- Run the native --pb-u01-selfcheck smoke (no network, UI or account use).
- Run the inherited complete M36.7 Godot source verification, export,
  packaged Windows checks, and exact-commit artifact manifest checks.
- Upload only private CI artifacts; do **not** call production publisher,
  change DNS, alter release update.json, or announce to HerbyBot.

Human Windows preview smoke checklist (not proven by source tests):

- Launch on Windows 10/11 with WebView2 installed; verify 1280x720 and a
  narrower resized window, keyboard tab focus and all five main actions.
- Play Web: verify Web loads in the actual app rather than an external
  browser; sign in; refresh; return to menu; reopen and confirm the expected
  Web local storage remains after the launcher restarts.
- Confirm Web login redirects, popups and any Steam OAuth callback work.
  If they don't, use browser fallback and fix the auth flow before release.
- Start World from the menu, load existing non-test profile, save and quit,
  return to menu, relaunch, compare profile inventory, progression, currency,
  companion IDs, settings, recovery copies and file checksums.
- Use Check World Updates with no new version; decline the update and choose
  Play Current Version. With a **private test release only**, simulate a
  verified update and rollback. Existing older clients should accept the
  unchanged ZIP contents list, including the new launcher under the same name.
- Test completely offline: World remains playable, Web reports a normal
  connection failure and the main menu still opens.
- Test WebView2 runtime absent: Web displays a clear error and the external
  browser escape hatch works. No hidden installer runs without consent.
- Inspect the final binary/signatures and verify BUILD_COMMIT.txt, notes,
  package checksums and public patch-note delivery **before** any future
  production deployment.

## Candidate patch notes (not yet released)

- Play Primalbound Web or Primalbound World from one Windows main menu.
- Web runs in an embedded WebView2 view; Back to Menu and browser fallback
  remain accessible, with browser storage isolated from World saves.
- World opens as the existing Godot game and returns to the main menu on exit.
- The existing optional verified World updater and rollback remain available
  through Check World Updates. No progress migration is performed.

## PB-U01 reliability and navigation hardening

- Returning from Web to the menu and back does not refresh an active WebView2
  session, so an unfinished browser action or expedition is not reset by the
  launcher. Reload Web remains a deliberate action.
- Top-level navigation stays on first-party HTTPS Primalbound and Steam OpenID
  hosts. User-initiated links to other HTTPS sites open in the normal browser;
  non-user-initiated redirects and unsafe schemes are blocked.
- Third-party popups cannot silently navigate the embedded web session. Normal
  first-party and Steam sign-in popups use WebView2's default handling.
- Web navigation failures show a recoverable error with reload/browser options.
  Cancelled navigation does not falsely report a network outage.
- Unexpected World process exits return the launcher and display a warning.
- The native Windows no-UI selfcheck covers first-party domain spoofing,
  userinfo URLs, HTTP and local file URLs. Steam OpenID remains subject to a
  human Windows authentication smoke before public release.

## Actual playable Web entrypoint (W42) — November 2, 2026

A read-only review found the current branded static website builds a marketing
gateway under https://primalboundgame.com/web/, with a Continue button
targeting that same /web/ address. This path cannot be assumed to host
the React/Vite game without an unverified Cloudflare path proxy.

The active Render deployment of the W42 game and same-origin account API is
https://primalbound-cloud-preview.onrender.com/, deployed successfully from
commit b4254da2a8fc229523c60751a60d05fc60c4ba74. PB-U01 now opens
that game origin directly so Play Web is not trapped in the brand gateway.
Web browser storage remains isolated inside the WebView2 profile, so existing
players must sign in to the same game account to retrieve available cloud
progress. **No automatic cross-origin storage migration or cloud-save copy.**

Do not switch the launcher to the branded /web/ route until that route is
demonstrably serving the game itself with the correct API, cookies and account
recovery, and a real Windows WebView2 integration test passes.

As of this review, the latest publicly published World download remains
M36.6. M36.7 is still a private Godot development branch; the standalone
native-preview testing instructions should use a separate backed-up copy of
the current verified M36.6 distribution.

## PB-U01 release-gate continuation — 3 November 2026

- The new private automated gate accepts the exact **completed** report header
  (commit and successful source/packaged status); it does not reject unrelated
  gameplay summaries that mention pending jobs.
- Added negative tests for incomplete headers that include misleading pass
  phrases later in the report, explicit failed results and benign pending
  crafting descriptions.
- On a **successful** SHA-256 verified standalone Windows update, the
  post-exit helper starts the installed unified launcher with --updated, and
  the menu shows a success notice. This preserves the Web/World selection
  instead of opening World directly. The prior verified rollback/recovery
  path remains intact and no player-save files are touched.
- This is not a production update; actual Windows upgrade/rollback, WebView2
  login and profile persistence remain required manual release gates.

## Embedded browser dependency gate — 3 November 2026

- The Windows launcher now keeps failed WebView2 content hidden across resize
  events, allowing the retry/return-to-menu message to remain visible.
- When Microsoft Edge WebView2 Runtime is absent, the game offers an explicit
  **Get WebView2 Runtime** button that opens Microsoft's official download
  page; there is no automatic download or installation.
- Existing **Open in Browser** remains an alternative for offline/error cases.
- Added source assertions and isolated native UI smoke checks covering the
  missing-runtime button's visibility and removal after recovery. A real
  missing-runtime machine test is still required before publication.
