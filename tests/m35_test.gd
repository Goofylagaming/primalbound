extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	check(M35Preferences.SCHEMA == 350, "M35 preferences use an independent 350 envelope")
	check(not M35Preferences.valid_envelope({"schema": 330, "settings": M35Preferences.DEFAULTS}), "campaign saves cannot be mistaken for M35 preferences")
	var defaults := M35Preferences.DEFAULTS.duplicate(true)
	var envelope := {"schema": 350, "settings": defaults}
	check(M35Preferences.valid_envelope(envelope), "default preference envelope validates independently")
	var malformed := M35Preferences.normalize({"settings": {"resolution": "9999x9999", "fps_cap": 7, "hud_scale": 12.0, "captions": true, "untrusted": "ignored"}})
	check(malformed.resolution == "1280x720" and malformed.fps_cap == 60, "invalid display settings fall back to supported values")
	check(float(malformed.hud_scale) == 1.35 and not malformed.has("untrusted"), "UI scale is clamped and unknown keys are discarded")
	check(M35Preferences.valid_envelope({"schema": 350, "settings": malformed}), "normalized preferences serialize to a valid envelope")
	var backup_settings := M35Preferences.DEFAULTS.duplicate(true)
	backup_settings.font_scale = 1.1
	var primary_file := FileAccess.open(M35Preferences.TEST_PATH, FileAccess.WRITE)
	primary_file.store_string("broken preferences")
	primary_file.close()
	var backup_file := FileAccess.open(M35Preferences.TEST_PATH + ".bak", FileAccess.WRITE)
	backup_file.store_string(JSON.stringify({"schema": 350, "settings": backup_settings}))
	backup_file.close()
	M35Preferences._load()
	var preserved_primary := FileAccess.open(M35Preferences.TEST_PATH, FileAccess.READ)
	var primary_text := preserved_primary.get_as_text() if preserved_primary != null else ""
	if preserved_primary != null:
		preserved_primary.close()
	check(float(M35Preferences.settings.font_scale) == 1.1 and M35Preferences.load_error.contains("backup"), "invalid preferences recover the last good backup without resetting unrelated progress")
	check(primary_text == "broken preferences", "recovery leaves the rejected source settings file unchanged")
	check(M35Preferences.update_setting("font_scale", 1.2), "preferences can be saved after recovering from an invalid primary file")
	var saved_primary: Variant = M35Preferences._read_preferences(M35Preferences.TEST_PATH)
	var saved_backup: Variant = M35Preferences._read_preferences(M35Preferences.TEST_PATH + ".bak")
	check(M35Preferences.valid_envelope(saved_primary) and float(saved_primary.settings.font_scale) == 1.2, "recovered preferences become a valid primary settings file")
	check(M35Preferences.valid_envelope(saved_backup) and float(saved_backup.settings.font_scale) == 1.1, "last good backup remains intact while the recovered file is saved")
	check(M35Preferences.update_setting("captions", false), "a later save safely replaces an existing backup")
	saved_backup = M35Preferences._read_preferences(M35Preferences.TEST_PATH + ".bak")
	check(M35Preferences.valid_envelope(saved_backup) and float(saved_backup.settings.font_scale) == 1.2 and bool(saved_backup.settings.captions), "backup rotation keeps the immediately previous valid preferences")
	var preferences_directory := DirAccess.open(ProjectSettings.globalize_path("user://"))
	var rejected_path := ""
	if preferences_directory != null:
		for file_name in preferences_directory.get_files():
			if str(file_name).begins_with("m35_test_preferences.json.rejected."):
				rejected_path = ProjectSettings.globalize_path("user://" + str(file_name))
				break
	var rejected_file := FileAccess.open(rejected_path, FileAccess.READ) if not rejected_path.is_empty() else null
	var rejected_text := rejected_file.get_as_text() if rejected_file != null else ""
	if rejected_file != null:
		rejected_file.close()
	check(rejected_text == "broken preferences", "the rejected primary settings file is retained beside the recovered preferences")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(M35Preferences.TEST_PATH))
	DirAccess.remove_absolute(ProjectSettings.globalize_path(M35Preferences.TEST_PATH + ".bak"))
	if not rejected_path.is_empty():
		DirAccess.remove_absolute(rejected_path)
	var magic := M35Pools.acquire_magic_projectile()
	magic.spell_id = str(MagicCatalog.spell_ids(1)[0])
	magic.refresh_appearance()
	M35Pools.release_projectile(magic)
	var magic_again := M35Pools.acquire_magic_projectile()
	check(magic_again == magic, "magic projectile is reused from its bounded pool")
	magic_again.reset_for_pool()
	M35Pools.release_projectile(magic_again)
	var ranged := M35Pools.acquire_ranged_projectile()
	M35Pools.release_projectile(ranged)
	check(M35Pools.pool_counts().ranged == 1, "ranged projectile returns to its pool")
	var label := M35Pools.acquire_damage_label()
	M35Pools.release_damage_label(label)
	var label_again := M35Pools.acquire_damage_label()
	check(label_again == label, "combat damage labels are reused")
	M35Pools.release_damage_label(label_again)
	print("[Primalbound World] M35 CORE PASS: %d checks / preference validation, bounded projectile and combat-text pools" % checks if failures.is_empty() else "FAIL: M35 CORE / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
