class_name PB_CreatureAssets
extends RefCounted
## Only explicitly attributed, provenance-verified candidates may load.
const CANDIDATES := {
 "carnotaurus": {
  "path": "res://assets/creatures/carnotaurus/model.glb",
  "creator": "Cenker Turhan",
  "license": "CC BY 4.0",
  "source": "https://sketchfab.com/3d-models/carnotaurus-dinosaur-548c9a0575b14deaae1f12ca9a6c31ca"
 },
 "triceratops": {
  "path": "res://assets/creatures/triceratops/model.glb",
  "creator": "wojciechmiedziocha",
  "license": "CC BY 4.0",
  "source": "https://sketchfab.com/3d-models/triceratops-dinosaur-87527079bad44917ab1b98a456b46c7e"
 },
 "allosaurus": {
  "path": "res://assets/creatures/allosaurus/model.glb",
  "creator": "FunkoDrunko",
  "license": "CC BY 4.0",
  "source": "https://sketchfab.com/3d-models/allosaurus-fc2918c4ed474b99b8d61c73879c195c"
 }
}
static func model_path(species_id: String) -> String:
 if not CANDIDATES.has(species_id): return ""
 return str(CANDIDATES[species_id].path)
static func credit(species_id: String) -> Dictionary:
 return CANDIDATES.get(species_id, {}).duplicate(true)
