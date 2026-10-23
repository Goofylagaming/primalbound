# Public Windows downloads

Source stays private in Goofylagaming/primalbound. Public Windows binaries and checksums are published to Goofylagaming/primalbound-downloads.

## One-time credential setup

Create a fine-grained GitHub personal access token owned by Goofylagaming with access to ONLY primalbound-downloads. Grant repository Contents: Read and write (Metadata read is automatic); no private source access is needed. Choose an expiry and renew before it expires. Store it as the private primalbound repository's Actions secret DOWNLOADS_TOKEN. Never commit or paste the token into a chat.

Run the Publish verified Windows download workflow manually once to check publication. It runs on successful Primalbound World M18 completion and every half hour at minutes 17 and 47. Scheduled runs may be delayed by GitHub. Missing credentials produce a setup summary and no publication.

## Eligible builds

Full successful push/manual workflows named Primalbound World M<number>, on ai/primalbound-world-m<number>, at .github/workflows/m<number>-ci.yml (M16 or later). They must provide both Windows and Verification artifacts with the existing finalized packaging manifest. Core/source-only checks, PR workflows, forks, failed builds and expired artifacts are excluded. New milestones retaining this convention are discovered by the scheduled check. A higher milestone takes priority; older runs cannot replace a newer release.

The publisher checks the run, artifact digest, manifest commit, source/Windows suite counts, ZIP checksum, executable checksum, and an exact public package file allowlist. It publishes only PrimalboundWorld-Windows.zip and SHA256SUMS.txt. Source archives and verification logs remain private. Publishing code runs from main and never executes artifact contents.

## Shareable links

https://github.com/Goofylagaming/primalbound-downloads/releases/latest

https://github.com/Goofylagaming/primalbound-downloads/releases/latest/download/PrimalboundWorld-Windows.zip

Releases use the normal Latest label for stable download URLs; release titles and notes identify them as development playtests. The source-code archives GitHub automatically displays contain only the public downloads repository documents, not the game source. Installed game copies do not self-update.
