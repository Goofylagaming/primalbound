# Primalbound independent browser game

This is the **independent, React/Vite implementation** of Primalbound, hosted outside Floot. Unreal source remains in the parent `Source/` directory and is unaffected.

## Development

```bash
cd web
npm install
npm run dev
```

## Render deployment

- Repository: `Goofylagaming/primalbound`
- Branch: `ai/primalbound-independent-web` for staging, later use `main`
- Build command: `cd web && npm install && npm run build`
- Publish path: `web/dist`
- Type: **Static Site** (free tier subject to bandwidth/build usage)

## Migration caveats

- Current progress is saved in each browser's localStorage. Cross-domain transfer from the Floot game requires a **manual export/import**; browsers prohibit automatic access to other origins' localStorage. Do not delete the old Floot project until save and artwork migration are tested.
- Creature and biome artwork currently references the public Floot CDN *as temporary asset links*. Copy those images into `web/public/assets/` for complete independence before retiring Floot.
- Accounts, cloud saves, multiplayer, server-authoritative currency and real-money VIP purchases are **not yet enabled**. They require a backend, database, identity and safeguards.
- The web game preserves original Primalbound gameplay concepts: 5 biomes, 50 levels per biome, recruitable dinosaurs, special abilities, idle gathering, Prime ascension and achievements.
- Source is AI-authored and independent of Floot's platform components/runtime.
