# Prime Ascent private candidate verification — 31 October 2026

This is a private development candidate, not release approval. W42.1 notes are stamped to the reviewed gameplay assets. Desktop remains unpublished.

- Full gameplay suite: 1,028 passed, zero failures after compact Ascent and inventory encoding.
- Real App browser flows at 1280px and 320px: start, reload, victory claim, leave, cancellation, defeat reload and locked entry passed without page errors or horizontal overflow. Winning-flow fixtures use synthetic strong companions; these are interaction checks, not balance evidence.
- Capacity: 300 synthetic crowded-save cases (four held-job/identity fixtures × five families × three ranks × five seeds), every encounter round checked. Includes 192 individuals, 18,336 bonds and full trophy histories. Largest encoded save: 241,809 bytes against the unchanged 250,000-byte limit. Exact decoded equality and source preservation asserted.
- Compact snapshot tests cover added/removed fields, arrays, null, malformed tags, duplicate keys, prototype keys and depth bounds. Inventory tests preserve absent/false/true lock flags, extra fields and reject malformed encoded row lengths.
- Growth/Prime browser regression passed after moving purchases on demand. Stamina recovery domain and browser tests passed: rest/tonic amounts, costs, cooldowns and reload were verified at 1280px and 320px.

## Remaining gates

- Production asset build and size gate now pass: 449,124 raw / 147,962 gzip bytes. Margin remains narrow; rerun after every asset change. Exact-commit full release verification is still pending.
- Completed: 37 cloud-server tests; oversized compact literals and invalid origins reject without changing source data; separate-process crowded-campaign reload and next-round RNG parity pass.
- Crowded browser reload passed at 1280px and 320px with 192 companions, 180 items, bonds and held jobs preserved across Ascent defeat/reload/exit. Real browser stamina recovery controls also passed.
- Review diff, final combined notes, stamp, exact-commit full build, cloud tests, private CI and release eligibility before any publication.
- Preserve the Desktop hold and prevent duplicate automatic announcements.

