extends SceneTree
## Run only through tools/shared_core_smoke.py: isolated project, no production autoloads.
const Catalog = preload("res://scripts/shared_core/catalog.gd")
const Entry = preload("res://scripts/shared_core/launcher_entry.gd")
var failures: int = 0
var checks: int = 0

func _initialize() -> void:
	call_deferred("_run")

func _check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		push_error("SC01: " + message)

func _run() -> void:
	var loaded: Dictionary = Catalog.load_catalog()
	_check(loaded.ok, "bundled catalogue loads")
	if not loaded.ok:
		quit(1)
		return
	_check(loaded.catalog.creatures.size() == 49, "49 base entries")
	_check(Catalog.entries(loaded.catalog, "kentro").size() == 1, "ID search")
	_check(Catalog.entries(loaded.catalog, "DEATH ROLL")[0].id == "deino", "case-insensitive ability search")
	_check(not Catalog.load_catalog("bad json").ok, "malformed JSON rejected")
	var bad: Dictionary = loaded.catalog.duplicate(true)
	bad.schema_version = 2
	_check(not Catalog.validate(bad).is_empty(), "unknown schema rejected")
	bad = loaded.catalog.duplicate(true)
	bad.schema_version = true
	_check(not Catalog.validate(bad).is_empty(), "boolean schema rejected")
	bad = loaded.catalog.duplicate(true)
	bad["save"] = {"level": 999}
	_check(not Catalog.validate(bad).is_empty(), "save injection rejected")
	bad = loaded.catalog.duplicate(true)
	bad.creatures.append(bad.creatures[0].duplicate())
	_check(not Catalog.validate(bad).is_empty(), "duplicate ID rejected")
	bad = loaded.catalog.duplicate(true)
	bad.creatures[0].append(999)
	_check(not Catalog.validate(bad).is_empty(), "extra columns rejected")
	bad = loaded.catalog.duplicate(true)
	bad.source.commit = "main"
	_check(not Catalog.validate(bad).is_empty(), "unpinned provenance rejected")
	var entries: Array = Catalog.entries(loaded.catalog)
	entries[0].name = "changed"
	_check(Catalog.entries(loaded.catalog)[0].name != "changed", "returned entries cannot mutate catalogue")
	loaded.catalog.creatures.clear()
	_check(Catalog.load_catalog().catalog.creatures.size() == 49, "fresh load is independent")
	var entry = Entry.new()
	root.add_child(entry)
	await process_frame
	_check(entry.entry_button.visible, "launcher button visible")
	entry.open_catalog()
	await process_frame
	_check(entry.item_list.item_count == 49, "UI lists all entries")
	var original_overlay = entry.overlay
	entry.open_catalog()
	_check(entry.overlay == original_overlay, "double open does not duplicate panel")
	entry.search.text = "kentro"
	entry.search.text_changed.emit("kentro")
	_check(entry.item_list.item_count == 1 and entry.details.text.contains("Kentrosaurus"), "UI search selects detail")
	entry.search.text_changed.emit("__no_match__")
	_check(entry.item_list.item_count == 0 and entry.details.text.contains("No matching"), "empty search state")
	var escape := InputEventKey.new()
	escape.keycode = KEY_ESCAPE
	escape.pressed = true
	entry._input(escape)
	_check(entry.overlay == null and entry.entry_button.visible, "Escape restores launcher")
	entry.open_catalog()
	await process_frame
	_check(entry.item_list.item_count == 49, "reopen resets transient filter")
	entry.close_catalog()
	entry.queue_free()
	await process_frame
	print("SC01_NATIVE checks=%s failures=%s" % [checks, failures])
	quit(1 if failures else 0)
