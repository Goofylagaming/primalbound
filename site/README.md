# Primalbound player wiki website

Two separate full player-guide routes, generated as dependency-free static HTML:
- `/web/wiki/`: Primalbound Web, W26.28 Preview snapshot
- `/world/wiki/`: Primalbound World/Desktop, M36.4 Windows playtest

Also includes minimal `/`, `/web/`, and `/world/` navigation landing pages. This is a **staging-ready website section**, not an assertion that primalboundgame.com is already hosted.

## Source and build

Wiki articles are generated from the existing canonical guides:
- `docs/PRIMALBOUND_WEB_COMPLETE_PLAYER_GUIDE.md`
- `docs/PRIMALBOUND_WORLD_DESKTOP_COMPLETE_PLAYER_GUIDE.md`

Run `node site/scripts/build-wikis.mjs` to update `site/dist`; then run `node site/scripts/build-wikis.mjs --check` and `node site/tests/wiki.test.mjs`. The renderer and scripts require Node 20+ and no external packages. Local preview: `python -m http.server 8000 --directory site/dist`.

Static host build command: `node site/scripts/build-wikis.mjs`. Publish directory: `site/dist` (served as the **site root**, so routes map to `/web/wiki/` and `/world/wiki/`). All CSS and JS use relative URLs. Each page includes mobile navigation, full-text section search, deep links, tables, accessibility labels and a guide version notice.

## Deployment safety

Do not point production Cloudflare DNS at this branch or merge into a production deploy branch until the owner approves. The existing Floot Web game, Render cloud service, Hollow Valley pages, World downloads, player accounts and saves are unchanged. After a separate website repository/Cloudflare Pages destination is selected, transfer/integrate `site/` with the broader home/news/support routes and test on staging.

Web and World progression are **not** linked by the wiki.
