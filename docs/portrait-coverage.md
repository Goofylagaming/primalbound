# Primalbound portrait batches

The independent GitHub/Render game is the active target. The separate Floot application upgrade remains paused; its existing asset library hosts artwork only. No app code or deployment on Floot is changed by these portrait batches.

## Installed artwork

The initial Baryonyx example and five batches of ten are mapped in `web/src/speciesPortraits.js`. The shared map is applied before React renders, covering Sanctuary, growth, gear loadouts and combat wherever those species are displayed. Existing artwork, creature IDs and player save data are not replaced.

Batch 1: Amargasaurus, Brontosaurus, Carcharodontosaurus, Diplodocus, Megalosaurus, Microraptor, Yutyrannus, Titanosaur, Lystrosaurus, Dimetrodon.

Batch 2: Ceratosaurus, Herrerasaurus, Troodon, Austroraptor, Utahraptor, Achillobator, Acrocanthosaurus, Dryosaurus, Hypsilophodon, Tenontosaurus.

Batch 3: Diabloceratops, Kentrosaurus, Beipiaosaurus, Oviraptor, Avaceratops, Parasaurolophus, Brachiosaurus, Iguanodon, Shantungosaurus, Quetzalcoatlus. Images were visually reviewed; Kentrosaurus and Iguanodon received revised portraits before installation. All ten final assets returned HTTP 200 and valid 1024-by-1024 PNG data before committing.

These are stylized game interpretations, not scientific reconstructions. Dedicated portrait coverage is still incomplete; generic fallbacks or hybrid composite portraits remain for other creatures.

## Continue without duplicates

From `web`, run `node scripts/portrait-audit.mjs`. This read-only audit reports the combined portrait coverage and the next ten missing species in roster order. Check this before generating another batch. Add new images and a ten-ID ledger entry to `PORTRAIT_BATCHES`, update the test expectations, then run the web and server build gates and verify the deployed asset paths. Do not rename species/save IDs to match image filenames.

The previously installed bulk gear breakdown feature is unchanged by this artwork-only update.


Batch 4: Compsognathus, Minmi, Deinonychus, Suchomimus, Argentinosaurus, Styracosaurus, Albertosaurus, Deinocheirus, Pachyrhinosaurus, Protoceratops. This batch uses original self-hosted SVG field-guide portraits under `web/public/portraits/batch4/`, avoiding a new third-party art dependency. They are stylized game portraits rather than scientific reconstructions.


Batch 5: Monolophosaurus, Duneback Ceratops, Pegomastax, Dodo, Moschops, Titanoboa, Megalania, Carbonemys, Sarcosuchus, Kaprosuchus. These are original self-hosted SVG field-guide portraits under `web/public/portraits/batch5/`, continuing the dependency-free style used for batch 4.
