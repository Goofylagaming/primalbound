# Primalbound cloud accounts (preview)

Independent Node.js server for the Primalbound React browser game. Only the new Primalbound database is used; it does not touch Hollow Valley accounts, Steam, Stripe or Render services.

## Identity and security

- Player-chosen username and minimum 12-character password (no email or Steam linking in this preview).
- Passwords are salted scrypt hashes; no plaintext password logging or storage.
- HTTPS same-origin **Secure / HttpOnly / SameSite=Lax** session cookie; server stores only SHA-256 session token hashes and 14-day expirations.
- Strict Origin requirement for state-changing requests; per-IP registration/login throttles plus per-account lockout.
- Separate PostgreSQL users, sessions, revision-controlled saves. Saves can only be accessed by the authenticated player.
- Conditional revision saves return 409 on conflict, preventing a second device silently overwriting recent progress.
- Up to 250 KB per save; local JSON backups remain available in the game's Legacy tab.

**Important:** The economy and battle engine remain browser-authoritative and thus are **not cheat-proof**. Until server-side action validation exists, there must be no competitive rewards, cross-player trading, or VIP cash-linked currency.

## Run locally

```bash
cd web && npm install && npm run build
cd ../server && npm install && DATABASE_URL='postgres://...' PORT=3000 npm start
```

## Render preview

- New Render web service serving `web/dist` and same-origin `/api` endpoints
- New Postgres database in same region
- Build: `cd web && npm install --no-audit --no-fund && npm run build && cd ../server && npm install --no-audit --no-fund && npm test`
- Start: `node server/index.mjs`
- Env: `DATABASE_URL` (internal PostgreSQL URL), `NODE_VERSION=22`, and `TEMP_DATABASE=true` for a temporary free database. If unset, the API treats Postgres as temporary. For paid Postgres with verified Render PITR, use `TEMP_DATABASE=false` and set `DATABASE_RECOVERY_WINDOW_DAYS` to the current recovery window.
- Set `DATABASE_SSL=require` only when using TLS database connection with a verifiable cert.

Free Render Postgres expires after 30 days and provides no backups; keep `TEMP_DATABASE=true` for it. A paid Postgres deployment can advertise its configured point-in-time recovery window. The account panel still recommends JSON exports for longer-term protection.

## Import previous progress

1. On the original `primalbound-web-preview.onrender.com`, open Legacy and **Export Save** JSON.
2. Open the new cloud preview and use Legacy **Import Save**.
3. Open Player Account, register or sign in, and choose **Upload this device to cloud**. Overwriting an existing account save requires explicit confirmation.
4. The account page shows saved stage, cloud revision, and last saved time. Future changes autosync.

## Production readiness not yet completed

- Backup and restore rehearsal on the paid Preview database before production cutover.
- Email verification and password reset (users must safeguard their preview credentials).
- Automated account abuse controls beyond a single free server's in-process IP limits.
- Server-authoritative battle rewards and economy before multiplayer/VIP/trading.
- Dedicated production hostname and cutover from old URL after save-migration testing.


## Current deployment — 26 October 2026

- Static game: `primalbound-web-preview` at `https://primalbound-web-preview.onrender.com` (live).
- Cloud account app: `primalbound-cloud-preview` at `https://primalbound-cloud-preview.onrender.com`, service `srv-dbbhn3c9v7es73f9n0p0` (live and connected).
- PostgreSQL: `primalbound-cloud-preview-db`, ID `dpg-dbbgtm8u01pc73bb0ncg-a`, Singapore, paid plan `0.1c-256mb`, status available.
- The current Hobby workspace provides a 3-day Render point-in-time recovery window. W26.3 reports this only when the service's `TEMP_DATABASE=false` and `DATABASE_RECOVERY_WINDOW_DAYS=3` settings are current.
- Database credentials are not exposed by connected tools and are not stored in source control.

### Preview recovery settings

1. Confirm the Postgres plan and recovery window in the Render Dashboard before advertising them in the game.
2. Set `TEMP_DATABASE=false` and `DATABASE_RECOVERY_WINDOW_DAYS=3` on `primalbound-cloud-preview`; do not copy the internal database URL into source or chat.
3. Verify `/api/health` reports `accountsConfigured: true` and `/api/capabilities` reports `accounts: true` with the recovery window. Server startup creates only the Primalbound tables.
4. Before production cutover, verify a Render recovery/export and the account save/import flow without overwriting player records.

Cloud recoverability:
- Each successful revision write retains the previous save, up to 10 on-server revisions.
- Client offers a history browser and one-click recovery, plus separate per-account offline browser backups.
- Concurrent writes require a current revision and return HTTP 409 on conflict.
- Up to 10 cloud revisions are stored in the same database. Render paid Postgres PITR is separate and covers the workspace recovery window. Download JSON copies for longer retention; a restore rehearsal is still required before production cutover.
