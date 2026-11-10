extends RefCounted
## SC01 read-only catalogue adapter. No save access, reward grants, or network calls.
const Payload = preload("res://scripts/shared_core/catalog_payload.gd")
const COLUMNS: Array = ["id", "species", "name", "diet", "role", "skill", "ability", "rarity"]

static func _keys_are(value: Variant, expected: Array) -> bool:
	if not value is Dictionary or value.size() != expected.size():
		return false
	for key in expected:
		if not value.has(key):
			return false
	return true

static func _matches(value: Variant, pattern: String) -> bool:
	if not value is String:
		return false
	var regex := RegEx.new()
	if regex.compile(pattern) != OK:
		return false
	return regex.search(value) != null

static func _printable(value: Variant) -> bool:
	if not value is String or value.strip_edges().is_empty() or value.length() > 120:
		return false
	for index in range(value.length()):
		var code: int = value.unicode_at(index)
		if code < 32 or code == 127:
			return false
	return true

static func validate(value: Variant) -> String:
	if not _keys_are(value, ["schema_version", "content_version", "source", "scope", "columns", "creatures"]):
		return "Unexpected catalogue fields."
	if not (value.schema_version is int or value.schema_version is float) or value.schema_version != 1:
		return "Unsupported catalogue schema."
	if not _matches(value.content_version, "^[0-9]+\\.[0-9]+\\.[0-9]+$"):
		return "Invalid content version."
	if value.scope != "base-species-metadata-only" or value.columns != COLUMNS:
		return "Unsupported catalogue scope or columns."
	if not _keys_are(value.source, ["repository", "commit", "path", "base_rows_sha256"]):
		return "Invalid source fields."
	if value.source.repository != "Goofylagaming/primalbound" or value.source.path != "web/src/game.js":
		return "Unexpected catalogue source."
	if not _matches(value.source.commit, "^[a-f0-9]{40}$") or not _matches(value.source.base_rows_sha256, "^[a-f0-9]{64}$"):
		return "Unpinned or invalid catalogue source."
	if not value.creatures is Array or value.creatures.is_empty() or value.creatures.size() > 500:
		return "Invalid creature count."
	var ids: Dictionary = {}
	for row in value.creatures:
		if not row is Array or row.size() != COLUMNS.size():
			return "Invalid creature row."
		for cell in row:
			if not _printable(cell):
				return "Invalid creature metadata."
		if not _matches(row[0], "^[a-z][a-z0-9_-]{0,63}$") or ids.has(row[0]):
			return "Invalid or duplicate creature ID."
		ids[row[0]] = true
	if JSON.stringify(value).length() > 131072:
		return "Catalogue too large."
	return ""

static func load_catalog(text: String = Payload.TEXT) -> Dictionary:
	if text.length() > 131072:
		return {"ok": false, "error": "Catalogue too large.", "catalog": {}}
	var parser := JSON.new()
	if parser.parse(text) != OK:
		return {"ok": false, "error": "Catalogue JSON is invalid.", "catalog": {}}
	var message: String = validate(parser.data)
	if not message.is_empty():
		return {"ok": false, "error": message, "catalog": {}}
	return {"ok": true, "error": "", "catalog": parser.data.duplicate(true)}

static func entries(catalog: Dictionary, query: String = "") -> Array:
	var results: Array = []
	var needle: String = query.strip_edges().to_lower()
	for row in catalog.get("creatures", []):
		var entry: Dictionary = {}
		var searchable: String = ""
		for index in range(COLUMNS.size()):
			entry[COLUMNS[index]] = row[index]
			searchable += str(row[index]) + " "
		if needle.is_empty() or searchable.to_lower().contains(needle):
			results.append(entry)
	return results
