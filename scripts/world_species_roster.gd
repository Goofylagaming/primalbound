class_name WorldSpeciesRoster
extends RefCounted
## Original/CC0-compatible World visual roster keyed by prior PSK species names.
## This source stores NO extracted PSK geometry, textures, skeletons or animations.
## Stable campaign stages and reward metadata are unchanged.

const SPECIES_IDS: Array[String] = [
	"allosaurus", "carnotaurus", "ceratosaurus", "dilophosaurus",
	"herrerasaurus", "omniraptor", "world-austroraptor", "deinosuchus",
	"pteranodon", "diabloceratops", "dryosaurus", "tenontosaurus",
	"maiasaura", "pachycephalosaurus", "stegosaurus", "triceratops",
	"gallimimus", "hypsilophodon", "beipiaosaurus"
]

# Exact campaign identities for the original models currently available.
# Ambiguous guardians and species without an authored model keep their existing art.
const NAMED_GUARDIAN_SPECIES := {
	"Alpha Carnotaurus": "carnotaurus",
	"Prime Giganotosaurus": "giganotosaurus",
	"Blazing Giganotosaurus": "giganotosaurus",
	"Tidebreaker Giganotosaurus": "giganotosaurus",
	"Firecrest Therizinosaurus": "therizinosaurus",
	"Volcanic Ankylosaurus": "ankylosaurus",
	"Sunken Suchomimus": "suchomimus",
	"Deepwater Spinosaurus": "spinosaurus",
	"Ancient Triceratops": "triceratops",
	"Elder Allosaurus": "allosaurus",
	"Infernal Allosaurus": "allosaurus",
	"Ember Tyrant Rex": "tyrannosaurus",
	"Ancient Deinosuchus": "deinosuchus",
	"Abyssal Deinosuchus": "deinosuchus"
}

static func guardian_species_for_stage(stage: int) -> String:
	var info := ExpeditionCatalog.encounter(stage)
	if info.is_empty() or not bool(info.get("boss", false)): return ""
	return str(NAMED_GUARDIAN_SPECIES.get(str(info.name), ""))

static func species_for_stage(stage: int) -> String:
	if stage <= 0 or stage > ExpeditionCatalog.TOTAL_STAGES:
		return ""
	var info := ExpeditionCatalog.encounter(stage)
	if info.is_empty() or bool(info.get("boss", false)):
		return ""
	# M36.5 Mini Rex remains the fifth encounter of every 10-stage route.
	if int(info.get("level", 0)) % 10 == 5:
		return ""
	var completed_tens := (stage - 1) / 10
	var mini_rexes_before := completed_tens + (1 if stage % 10 > 5 else 0)
	var index := (stage - 1 - completed_tens - mini_rexes_before) % SPECIES_IDS.size()
	return SPECIES_IDS[index]

static func display_name(species_id: String) -> String:
	if species_id == "world-austroraptor":
		return "Austroraptor"
	var data := FieldGuideCatalog.profile(species_id)
	return str(data.get("name", species_id.capitalize()))

static func has_profile(species_id: String) -> bool:
	return species_id in SPECIES_IDS and not CreatureVisualCatalog.profile_for_species(species_id).is_empty()

static func visual_role(species_id: String) -> String:
	# Only the new wild Austroraptor uses a separate original procedural visual.
	# Existing companion profiles and stable save species IDs stay unchanged.
	if species_id == "world-austroraptor":
		return "field_austroraptor"
	return CreatureVisualCatalog.role_for_species(species_id)
