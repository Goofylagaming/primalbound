extends RefCounted
## SC02: reviewed identity links, not model, ability, ownership or progression grants.
const Catalog = preload("res://scripts/shared_core/catalog.gd")
const WorldGuide = preload("res://scripts/field_guide/field_guide_catalog.gd")
const WORLD_TO_WEB: Dictionary = {
	"tyrannosaurus": "rex", "allosaurus": "allo", "carnotaurus": "carno",
	"ceratosaurus": "cerato", "deinosuchus": "deino", "dilophosaurus": "dilo",
	"herrerasaurus": "herra", "omniraptor": "omni", "troodon": "troodon",
	"pteranodon": "ptera", "diabloceratops": "diablo", "dryosaurus": "dryo",
	"tenontosaurus": "tenonto", "maiasaura": "maia", "pachycephalosaurus": "pachy",
	"stegosaurus": "stego", "triceratops": "tri", "deinocheirus": "deinocheirus",
	"gallimimus": "galli", "hypsilophodon": "hypsi", "beipiaosaurus": "bei"
}

static func audit(mapping: Dictionary = WORLD_TO_WEB, source: Dictionary = {}) -> Dictionary:
	var loaded: Dictionary = Catalog.load_catalog() if source.is_empty() else {"ok": Catalog.validate(source).is_empty(), "catalog": source}
	if not bool(loaded.get("ok", false)):
		return {"ok": false, "error": "The bundled Web catalogue failed validation.", "rows": []}
	var catalogue: Dictionary = loaded.catalog
	var web_entries: Array = Catalog.entries(catalogue)
	var by_web: Dictionary = {}
	for entry in web_entries:
		by_web[str(entry.id)] = entry
	if mapping.size() != WorldGuide.ORDER.size():
		return {"ok": false, "error": "The World Field Guide changed; review its explicit identity mappings.", "rows": []}
	var reverse: Dictionary = {}
	for world_id in mapping:
		var web_id: Variant = mapping[world_id]
		if not world_id is String or not WorldGuide.valid_id(world_id) or not web_id is String or not by_web.has(web_id) or reverse.has(web_id):
			return {"ok": false, "error": "Invalid, missing or duplicate identity mapping.", "rows": []}
		var profile: Dictionary = WorldGuide.profile(world_id)
		if str(profile.name).to_lower() != str(by_web[web_id].species).to_lower():
			return {"ok": false, "error": "A mapped species identity changed; review the source data.", "rows": []}
		reverse[web_id] = world_id
	var rows: Array = []
	for entry in web_entries:
		var world_id: String = str(reverse.get(str(entry.id), ""))
		rows.append({"web": entry.duplicate(true), "world_id": world_id, "mapped": not world_id.is_empty(), "world": WorldGuide.profile(world_id)})
	return {"ok": true, "error": "", "rows": rows, "mapped_count": reverse.size(), "total": rows.size(), "content_version": catalogue.content_version, "source_commit": catalogue.source.commit}

static func find_world(world_id: String) -> Dictionary:
	var result: Dictionary = audit()
	if not bool(result.ok):
		return {}
	for row in result.rows:
		if str(row.world_id) == world_id and not world_id.is_empty():
			return row.duplicate(true)
	return {}

static func search(rows: Array, query: String = "", mapped_only: bool = false) -> Array:
	var matches: Array = []
	var needle: String = query.strip_edges().to_lower()
	for row in rows:
		if mapped_only and not bool(row.mapped):
			continue
		var words: String = str(row.world_id)
		for value in row.web.values():
			words += " " + str(value)
		if needle.is_empty() or words.to_lower().contains(needle):
			matches.append(row.duplicate(true))
	return matches
