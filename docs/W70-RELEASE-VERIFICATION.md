# W66–W70 complete candidate verification

The full completion source, not just the planners, is committed at `ee56f04ae7e12f1267f69bab7da0e26bb2c9f428`. Native integration run **42704702321** succeeded: **1,587 Web tests**, **61 cloud tests**, **97 desktop/mobile browser cases**. All passed with no skipped cases. The browser count comprises the prior 76 cases plus 21 completion cases across desktop Chromium and WebKit at 390px and 320px.

Verified gameplay manifest: `eebdbfbd252ad046be6a3152bd4dd893212a1a74137bb0687b230e73e69d47ee`.
Reviewed notes identity: `c95cc19f22a5d665c268731f11a7c18232a2cb25`.
Startup: **446,363 raw / 147,757 gzip JavaScript bytes**, below unchanged 450,000 / 148,000 caps.
Save format: **32**. Existing cloud cap remains 250,000 bytes; dense held-assignment save fixtures including genomes and investments passed.

Desktop and narrow-phone habitat screenshots were visually reviewed. The new controls fit and the displayed upgrade prices and nursery-care status agree with the tested models. The cleanup commit removes the one-off payload/integration workflow; normal exact-head Web/cloud checks and the read-only acceptance workflow remain. Three additional compatibility browser cases check the existing training project, breeding project and newly asynchronous habitat assignment actions; their outcome must be recorded from the cleanup-head run, not assumed from the prior 97 cases.

Release gates: final exact-head CI; confirm production still on the inspected W65 base; deployment matching the manifest and all fourteen ordered notes; cloud health and supported save behaviour; full wiki update preserving earlier chapters; HerbyBot's saved single opt-in-role Web announcement. No live release is claimed by this evidence document alone. The branded Web entrypoint links to the combined cloud/game service, whose API and client are deployed together. The separate static preview does not provide an account API; it offers the cloud host instead. Never overwrite player saves while verifying.

Feature scope and player instructions are in `W66-W70-COMPLETION.md`. W71–W80 implementation begins only after this release gate is satisfied. Future co-operative features need authenticated server-side membership/contribution validation rather than trusting browser save data.
