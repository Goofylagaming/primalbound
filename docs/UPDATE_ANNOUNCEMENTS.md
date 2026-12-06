# Primalbound update announcements

HerbyBot handles opt-in release notifications using its existing Discord connection. The zero-permission Primalbound role is self-assigned with Join updates / Leave updates in channel 1563032691581128784. Desktop posts go to 1563299448950362192; web posts go to 1563299603863052381. Everyone and direct user mentions are disabled. The bot checks every five minutes and deduplicates using its bot-authored Discord message history.

## Windows updates

The private source publisher verifies and publishes the Windows game ZIP plus checksum to Goofylagaming/primalbound-downloads. Keep the milestone README's first feature bullets short and current: up to the first three bullets are copied into release notes. HerbyBot announces only published non-draft, non-prerelease entries with both download assets. The permanent latest/download/PrimalboundWorld-Windows.zip URL stays the same.

## Web updates

On ai/primalbound-independent-web, update web/update-notes.json with a title and 1–3 player-facing bullets (at most 160 characters each) for each gameplay release. npm run build runs tests, Vite, the bundle budget, then scripts/release-info.mjs. The generated release-info.json records the commit, concise notes and SHA-256 of build-manifest.json.

HerbyBot waits for the static preview, cloud preview and public Hollow Valley game URL to agree on version and notes. It verifies each manifest hash, HTML entry and reachable JS/CSS assets. This avoids announcing a push while the web game is still deploying. Installed desktop games do not self-update.

The bot implementation and its tests live in Goofylagaming/hds-dashboard/primalbound_updates.py. Runtime [primalbound] log messages confirm role panel setup and delivery. Keep a single worker and preserve posted announcements for restart deduplication.
