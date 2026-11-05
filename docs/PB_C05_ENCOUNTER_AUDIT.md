# PB-C05 all-stage model audit

The source had seven dinosaur-named guardians without a corresponding species mapping. Those previously used the generic Alpha appearance. This update maps all seven and adds five original, stylised, guardian-only procedural species profiles for Giganotosaurus, Therizinosaurus, Ankylosaurus, Suchomimus and Spinosaurus. No save or gameplay species IDs are added.

The `--pb-c05-encounter-audit` runner checks all 10,000 deterministic ExpeditionCatalog entries, confirms 19 wildlife species have profiles, preserves Mini Rex slots, requires species-labelled guardians to resolve to their exact species and separately counts deliberately generic bosses (Grove Guardian and unnamed regional guardians). It also instantiates wildlife, named guardian, generic guardian and Mini Rex actor samples and checks visible stylised meshes. The JSON evidence is stored in `reports/m36-7/encounter-model-audit.json` by private CI.

Historical ordinary encounter catalog labels are replaced by generated species names in M36World. The audit counts those overrides instead of calling them wrong in-game species. These checks do not replace photographic QA of animations, materials and defeat poses, and do not audit independent dungeons or mutant bosses.

Health, rewards, combat, collisions, UI progression, saves and original licensed-asset exclusions remain unchanged.
