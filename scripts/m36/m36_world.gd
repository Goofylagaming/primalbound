class_name M36World
extends M35World
## M36 stores the M33 campaign in per-profile, checksummed local envelopes.
## M36.6 adds 19 original creature silhouettes to existing World stage slots.
## M36.5 Mini Rex remains the fifth encounter, with identical stage rewards and saves.

var mini_rex_spawn_stage := -1
var world_species_spawn_id := ""
var named_guardian_spawn_id := ""

func _mosswatch_courtyard_contains(pos: Vector3) -> bool:
	if tier != 1 or region != 0 or in_dungeon: return false
	var xz := Vector2(pos.x, pos.z)
	return Rect2(-84, -3, 47, 26).has_point(xz) or Rect2(-84, -3, 17, 46).has_point(xz) or Rect2(-61, 55, 26, 18).has_point(xz)

func _near_route(pos: Vector3) -> bool:
	return _mosswatch_courtyard_contains(pos) or super._near_route(pos)

func placement_clear(pos: Vector3, ignore: ResourceNode = null) -> bool:
	return not _mosswatch_courtyard_contains(pos) and super.placement_clear(pos, ignore)

func _build_zone() -> void:
	super._build_zone()
	if tier != 1 or region != 0 or in_dungeon: return
	# Joined town courtyards leave the combat camps and their rewards untouched.
	for plot in [[Vector3(-60.5, 0.013, 10), Vector3(47, 0.025, 26)], [Vector3(-75.5, 0.013, 20), Vector3(17, 0.025, 46)], [Vector3(-48, 0.013, 64), Vector3(26, 0.025, 18)]]:
		scenery.box(scenery, plot[0], plot[1], Color("8b8764"))

func mini_rex_encounter(stage: int) -> bool:
	var info := ExpeditionCatalog.encounter(stage)
	return not info.is_empty() and not bool(info.boss) and int(info.level) % 10 == 5

func _spawn_stage(stage: int, serial: int) -> void:
	mini_rex_spawn_stage = stage if serial == zone_serial and mini_rex_encounter(stage) else -1
	world_species_spawn_id = WorldSpeciesRoster.species_for_stage(stage) if serial == zone_serial else ""
	named_guardian_spawn_id = WorldSpeciesRoster.guardian_species_for_stage(stage) if serial == zone_serial else ""
	super._spawn_stage(stage, serial)
	if mini_rex_spawn_stage == stage and not enemies.is_empty():
		var current: WildEnemy = enemies[0]
		if is_instance_valid(current) and current is MiniRexEnemy:
			current.display_name = "%d / Mini Rex" % stage
			if is_instance_valid(player):
				player.emit_status("Stage %d: Mini Rex. Click the creature to attack." % stage)
	if not world_species_spawn_id.is_empty() and not enemies.is_empty():
		var wild: WildEnemy = enemies[0]
		if is_instance_valid(wild) and wild is WorldSpeciesEnemy:
			wild.display_name = "%d / %s" % [stage, WorldSpeciesRoster.display_name(world_species_spawn_id)]
			if is_instance_valid(player):
				player.emit_status("Stage %d: %s. Click the creature to attack." % [stage, WorldSpeciesRoster.display_name(world_species_spawn_id)])
	mini_rex_spawn_stage = -1
	world_species_spawn_id = ""
	named_guardian_spawn_id = ""

func _make_enemy() -> FrontierEnemy:
	if not named_guardian_spawn_id.is_empty():
		var guardian := load("res://scripts/named_guardian_enemy.gd").new() as FrontierEnemy
		guardian.set("species_id", named_guardian_spawn_id)
		return guardian
	if mini_rex_spawn_stage > 0:
		return MiniRexEnemy.new()
	if not world_species_spawn_id.is_empty():
		var animal := WorldSpeciesEnemy.new()
		animal.species_id = world_species_spawn_id
		return animal
	return super._make_enemy()


func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM36"
	if is_instance_valid(hud):
		for label in hud.root_control.find_children("*", "Label", true, false):
			if label.text.begins_with("PRIMALBOUND / M36"):
				label.text = "PRIMALBOUND / M" + str(ProjectSettings.get_setting("application/config/version", "0.36.7")).trim_prefix("0.").trim_suffix(".0")
		if hud.has_method("set_status"):
			hud.call("set_status", "Ready to explore. Open the Journal for routes and services.")

func _make_mission_save() -> MissionLodgeSave:
	return M36Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M36HUD.new()

func m36_save() -> M36Save:
	return frontier_store as M36Save

func m36_profile_id() -> String:
	return str(M36Profiles.active_profile_id)

func m36_profile_path() -> String:
	return M36Profiles.profile_path(m36_profile_id())

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M33Save.M33_VERSION
	return data

func save_progress(manual: bool = false) -> bool:
	if training_session_active:
		return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():
		return false
	if testing:
		return true
	if save_blocked or not is_instance_valid(fstate) or not M36Save.profile_id_valid(m36_profile_id()):
		return false
	m33_state().effective_now()
	var store := m36_save()
	var ok := store.write_profile(m36_profile_id(), snapshot(), m36_profile_path())
	hud.save_status = "M36 saved locally · %s" % str(M36Profiles.active_profile().get("name", "Profile")) if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual: bool = false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	var store := m36_save()
	var profile_id := m36_profile_id()
	var path := m36_profile_path()
	var data := store.load_profile(profile_id, path, M36Profiles.legacy_path)
	if data.is_empty():
		var existing := false
		var source_paths: Array[String] = [path, path + ".bak"]
		source_paths.append_array(M36Profiles.legacy_save_paths())
		for source_path in source_paths:
			if FileAccess.file_exists(source_path):
				existing = true
				break
		save_blocked = existing
		if manual or save_blocked:
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_profile(profile_id, data, path):
		save_blocked = true
		if manual:
			player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func _restore_progress(data: Dictionary) -> void:
	await super._restore_progress(data)
	if is_instance_valid(hud):
		var recovery := " · recovered from history" if m36_save().recovered_history else (" · recovered from backup" if m36_save().recovered_backup else "")
		hud.save_status = "M36 profile loaded%s" % recovery
		hud.refresh()

func sync_cloud_profile() -> Dictionary:
	if not M36CloudClient.is_signed_in():
		return {"ok": false, "reason": "Sign in from the profile screen before syncing."}
	if not M36CloudClient.preview_acknowledged and bool(M36CloudClient.capabilities.get("temporaryDatabase", false)):
		return {"ok": false, "reason": "Review the temporary cloud storage notice on the profile screen before syncing."}
	var profile := M36Profiles.active_profile()
	if str(profile.get("cloud_user_id", "")) != M36CloudClient.user_id:
		return {"ok": false, "reason": "This local profile is not linked to the signed-in account. Sign in from the profile screen and compare copies first."}
	if not save_progress(false):
		return {"ok": false, "reason": "Save locally first; cloud sync is unavailable during combat, travel, or a blocked save."}
	var payload := snapshot()
	var remote := await M36CloudClient.fetch_world_save()
	if not bool(remote.get("ok", false)):
		return {"ok": false, "reason": str(remote.get("error", "Cloud save could not be read."))}
	var revision := int(remote.get("revision", 0))
	var checksum := M36Save.payload_checksum(payload)
	if remote.get("payload") is Dictionary and M36Save.payload_checksum(remote.payload) == checksum:
		M36Profiles.record_cloud_revision(m36_profile_id(), revision, str(remote.get("updated_at", "")), checksum)
		return {"ok": true, "reason": "Local and cloud saves already match at revision %d." % revision}
	if revision != int(profile.get("cloud_revision", 0)):
		return {"ok": false, "reason": "The cloud save changed since this profile last checked it. Nothing was overwritten; return to the profile screen to compare both copies."}
	var result := await M36CloudClient.upload_world_save(payload, revision)
	if not bool(result.get("ok", false)):
		return {"ok": false, "reason": str(result.get("error", "Cloud upload failed."))}
	M36Profiles.record_cloud_revision(m36_profile_id(), int(result.revision), str(result.get("updated_at", "")), str(result.get("checksum", checksum)))
	return {"ok": true, "reason": "Cloud save updated to revision %d. Local progress remains saved on this device." % int(result.revision)}
