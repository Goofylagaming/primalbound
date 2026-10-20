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
- Env: `DATABASE_URL` (internal PostgreSQL URL), `NODE_VERSION=22`, `TEMP_DATABASE=true`
- Set `DATABASE_SSL=require` only when using TLS database connection with a verifiable cert.

**Free Render Postgres expires after 30 days and provides no backups.** It is exclusively for account testing, NOT permanent player progress. Upgrade to a durable database with backups before routing Hollow Valley's live Primalbound navigation to this service.

## Import previous progress

1. On the original `primalbound-web-preview.onrender.com`, open Legacy and **Export Save** JSON.
2. Open the new cloud preview and use Legacy **Import Save**.
3. Open Player Account, register or sign in, and choose **Upload this device to cloud**. Overwriting an existing account save requires explicit confirmation.
4. The account page shows saved stage, cloud revision, and last saved time. Future changes autosync.

## Production readiness not yet completed

- Durable paid DB and backup/restore rehearsal.
- Email verification and password reset (users must safeguard their preview credentials).
- Automated account abuse controls beyond a single free server's in-process IP limits.
- Server-authoritative battle rewards and economy before multiplayer/VIP/trading.
- Dedicated production hostname and cutover from old URL after save-migration testing.
