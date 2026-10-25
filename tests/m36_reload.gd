extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	var profile := M36Profiles.active_profile()
	check(M36Profiles.active_profile_id == "m36-reload-profile", "selected profile ID survives a separate process restart")
	check(str(profile.get("name", "")) == "Reload Test", "profile display metadata reloads from its independent catalog")
	var store := M36Save.new()
	var envelope := store.read_envelope(M36Profiles.profile_path(), M36Profiles.active_profile_id)
	check(M36Save.valid_envelope(envelope, "m36-reload-profile"), "per-profile campaign envelope survives a separate process restart")
	var payload := store.load_profile(M36Profiles.active_profile_id, M36Profiles.profile_path(), M36Profiles.legacy_path)
	check(M33Save.valid(payload) and not store.migrated_legacy, "reloaded M33 campaign data is readable without re-importing source files")
	print("[Primalbound World] M36 SEPARATE-PROCESS RELOAD %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)
