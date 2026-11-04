# PB-C02 Windows build with three bundled licensed models

This modifies the M36.7 Windows CI/export pipeline, not the live updater.
It verifies three immutable CC BY model sources, converts them to uncompressed
Godot-compatible GLBs, imports them, and tests their presence from the **actual
Windows executable**. Godot's PCK is embedded into PrimalboundWorld.exe.

The strict twelve-file ZIP update allowlist is unchanged. No loose models,
credentials, profile data, extracted Isle content, or background updater tokens
are added to the player download.

The private artifact contains PrimalboundWorld-Windows-M36-7.zip with:
- PrimalboundLauncher.exe: unified launcher/Web + World
- PrimalboundWorld.exe: Godot World and three embedded GLBs
- README, credits, licence files, build commit and test reports

The exact source SHA, optimized model SHA-256 fingerprints and CC BY provenance
are included in the verification artifact. Release is NOT authorized solely by
an automated pass; human Windows playback, orientation, model fit, animation,
Web sign-in and previous-profile restoration are not verified.

The existing game schema and public M36.6 release remain unchanged until
explicit separate public-publisher approval.
