extends Node

const CHECKPOINT_PATH := "user://m27_training_source_save.json"

func _comparable_source_snapshot(world: TrainingWorld, state: GrowthState) -> Dictionary:
	var snapshot := world._training_source_snapshot(state)
	snapshot.erase("stamina")
	var lodge: Dictionary = snapshot.get("mission_lodge",{})
	lodge.erase("last_clock_ms")
	snapshot["mission_lodge"] = lodge
	return snapshot

func _ready() -> void:
	var world: TrainingWorld = load("res://scenes/training.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(2.0).timeout
	var ok := world.ready_for_play and world.tier == 1 and world.region == 0 and is_instance_valid(world.training_point)
	if not ok:
		print("FAIL: M27 Training Grounds did not load at Mosswatch")
		get_tree().quit(1)
		return

	var state := world.fstate as GrowthState
	var old_frontier := state.frontier
	state.frontier = 1
	state.mutant_research.clear()
	var targets := TrainingCatalog.available_targets(state,1)
	var has_stage_one := false
	var has_future_stage := false
	var has_final_guardian := false
	var has_unseen_mutant := false
	for target in targets:
		var id := str(target.get("id",""))
		has_stage_one = has_stage_one or id == "stage:1"
		has_future_stage = has_future_stage or id == "stage:2"
		has_final_guardian = has_final_guardian or str(target.get("kind","")) == "final_guardian"
		has_unseen_mutant = has_unseen_mutant or str(target.get("kind","")) == "mutant"
	var reached_targets_ok := has_stage_one and not has_future_stage and not has_final_guardian and not has_unseen_mutant
	ok = ok and reached_targets_ok

	var first_profile: Dictionary = MutantCatalog.all_profiles()[0]
	var mutant_id := str(first_profile.id)
	state.mutant_research[mutant_id] = {"seen":true,"fought":false,"wins":0}
	var discovered := TrainingCatalog.available_targets(state,1)
	var found_discovered_mutant := false
	for target in discovered:
		if str(target.get("id","")) == "mutant:"+mutant_id:
			found_discovered_mutant = true
	ok = ok and found_discovered_mutant

	var owned := state.owned_creature_ids()
	if owned.is_empty():
		print("FAIL: M27 test profile has no owned companions")
		get_tree().quit(1)
		return
	state.active_party = [str(owned[0])]
	state.set_companion_summoned(true)
	state._sync_legacy_mirrors()
	world.apply_party_runtime()
	world.player.global_position = world.training_point.global_position
	var save_path := ProjectSettings.globalize_path("user://m26_progress.json")
	var save_contents := FileAccess.get_file_as_string("user://m26_progress.json") if FileAccess.file_exists("user://m26_progress.json") else ""
	var start_snapshot := _comparable_source_snapshot(world,state)
	var checkpoint := FileAccess.open(CHECKPOINT_PATH,FileAccess.WRITE)
	if checkpoint == null:
		print("FAIL: could not save M27 test checkpoint")
		get_tree().quit(1)
		return
	checkpoint.store_string(JSON.stringify({"frontier":state.frontier,"source_save":save_contents,"source_path":save_path}))
	checkpoint.close()
	var duplicate: Dictionary = world.start_training_session("stage:1","assessment",[str(owned[0]),str(owned[0])])
	var missing: Dictionary = world.start_training_session("stage:1","assessment",["not-owned"])
	ok = ok and not bool(duplicate.get("ok",true)) and not bool(missing.get("ok",true))
	ok = ok and not world.training_session_active and world.fstate == state and _comparable_source_snapshot(world,state) == start_snapshot

	var started: Dictionary = world.start_training_session("stage:1","assessment",state.active_party.duplicate(true))
	var session_started := bool(started.get("ok",false)) and world.training_session_active
	if not session_started:
		print("M27 detail / start=false reason=%s yard=%s ready=%s save_blocked=%s combat=%s tier=%d region=%d point=%s party=%s summoned=%s frontier=%d targets=%s"%[str(started.get("reason","")),str(world.training_yard_available()),str(world.ready_for_play),str(world.save_blocked),str(world.in_combat()),world.tier,world.region,str(is_instance_valid(world.training_point)),str(state.active_party),str(state.companion_summoned()),state.frontier,str(TrainingCatalog.available_targets(state,world.tier).map(func(item:Dictionary):return str(item.get("id",""))))])
		print("FAIL: M27 training session did not start")
		get_tree().quit(1)
		return
	ok = ok and session_started
	var isolated_state := world.fstate != state and world.player.state == world.fstate
	ok = ok and isolated_state
	var session_state := world.fstate as GrowthState
	session_state.creature_wallet.bones = maxi(0,session_state.creature_wallet.bones-7)
	session_state.frontier += 1
	session_state.award_growth_xp("combat")
	ok = ok and world.save_progress(true)
	ok = ok and (world.fstate as GrowthState).frontier == 2 and state.frontier == 1
	world.finish_training_session()
	var restored_state := not world.training_session_active and world.fstate == state and _comparable_source_snapshot(world,state) == start_snapshot
	ok = ok and restored_state
	var report_ok: bool = world.training_reports.size() == 1 and not bool(world.training_reports[0].get("won",true)) and str(world.training_reports[0].get("result","")) == "Stopped by player"
	ok = ok and report_ok
	var save_unchanged := (not FileAccess.file_exists("user://m26_progress.json") or FileAccess.get_file_as_string("user://m26_progress.json") == save_contents) and not FileAccess.file_exists("user://m27_progress.json")
	ok = ok and save_unchanged
	state.frontier = old_frontier
	print("M27 detail / targets=%s mutant_discovery=%s duplicate_rejected=%s unknown_rejected=%s start=%s reason=%s isolated=%s restored=%s report=%s save=%s"%[str(reached_targets_ok),str(found_discovered_mutant),str(not duplicate.get("ok",true)),str(not missing.get("ok",true)),str(session_started),str(started.get("reason","")),str(isolated_state),str(restored_state),str(report_ok),str(save_unchanged)])
	print("[Primalbound World] M27 TRAINING PASS: reached-only targets, discovered mutants, isolated party/economy/progression, no save and session-only assessment report" if ok else "FAIL: M27 training sandbox")
	get_tree().quit(0 if ok else 1)
