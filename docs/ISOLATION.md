# Project isolation rules

Primalbound World is a separate prototype.

- Do not modify `ai/primalbound-independent-web` from this branch.
- Do not call, migrate, or write to the browser game's account database.
- Do not reuse the live economy or player saves.
- Do not change Render services from this project.
- Local prototype persistence will use a separate schema and file path when added.
- Multiplayer rewards and trading require server-controlled validation and a two-client test before release.
