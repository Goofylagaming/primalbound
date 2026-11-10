# W76.1 — Privacy-first profile foundation (development only)

This first W76 slice provides strict, pure local profile-visibility rules and tests. The default is **private**, and guests always produce no shareable profile. Explicit opt-in can select display name, milestone count, collection count or saved build count. It never exports account identifiers, tokens, private inventory, the whole save or arbitrary user-defined keys.

A reviewed privacy change must match the current settings when confirmed. Opting out removes all selected fields. The code does **not** create a public URL, profile database, external API, share button, account settings UI, or a live deployment. Those require authenticated server-side access control, deletion, rate limiting and abuse controls before enabling sharing.

This foundation is intentionally isolated from format-33 gameplay saves, W73–W75 events and season records. No migration, economy action, production account write, or Web/World save synchronization is included. W77–W80 clan/co-op/community systems remain unimplemented.
