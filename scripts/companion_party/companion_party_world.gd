class_name CompanionPartyWorld
extends "res://scripts/mission_lodge/mission_lodge_world.gd"

const ARMOURY_POSITION:=Vector3(-59,0,17)
var armoury_point:CompanionArmouryPoint
var party_followers:Array[PartyCompanion]=[]
var last_combat_active:=false

func _make_mission_state()->MissionLodgeState:return CompanionPartyState.new()
func _make_mission_save()->MissionLodgeSave:return CompanionPartySave.new()
func _make_mission_hud()->MissionLodgeHUD:return CompanionPartyHUD.new()

func _point(kind:String,title:String,pos:Vector3,index:int=0)->FrontierPoint:
	var point:=CompanionPartyPoint.new();point.kind=kind;point.display_name=title;point.position=pos
	point.index=index;point.adventure=self;zone_root.add_child(point);points.append(point);return point

func _ready()->void:
	name="PrimalboundSanctuaryParty"
	super._ready()

func _create_actors()->void:
	player=MagicPlayer.new();player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN;add_child(player)
	companion=PartyCompanion.new();companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1);add_child(companion);companion.setup(player)

func _build_zone()->void:
	armoury_point=null
	super._build_zone()
	if tier!=1 or region!=0 or in_dungeon:return
	armoury_point=CompanionArmouryPoint.new();armoury_point.kind="armoury";armoury_point.display_name="Companion Armoury / Form Party";armoury_point.position=ARMOURY_POSITION;armoury_point.adventure=self
	zone_root.add_child(armoury_point);points.append(armoury_point)
	var art:=CompanionArmouryArt.new();art.position=ARMOURY_POSITION;zone_root.add_child(art)

func armoury_available()->bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and tier==1 and region==0 and not in_dungeon and is_instance_valid(armoury_point) and player.global_position.distance_to(armoury_point.global_position)<=5.0 and not save_blocked

func begin_stage_sweep(group:int,stage:int,runs:int,expected_token:String)->Dictionary:
	if not ready_for_play or transitioning or pending_spawn or raid_active or in_combat() or get_tree().paused or in_dungeon or save_blocked:
		return {"ok":false,"reason":"Finish the current encounter and visit a route marker outside combat."}
	if group<0 or group>4:return {"ok":false,"reason":"Unknown campaign route."}
	if player.global_position.distance_to(camps()[group])>3.0:return {"ok":false,"reason":"Approach this route marker first."}
	var first:=ExpeditionCatalog.first_stage(tier,region)+group*10
	if stage<first or stage>first+9:return {"ok":false,"reason":"That encounter is not on this route."}
	var state:=fstate as CompanionPartyState
	var before:=state.snapshot();var result:=state.commit_stage_sweep(stage,runs,expected_token)
	if result.ok and not save_progress(false):
		state.restore(before);return {"ok":false,"reason":"Save failed; the sweep was rolled back. "+frontier_store.last_error}
	if result.ok:result.reason="Stage %d cleared %d times. %d stamina spent; %d Expedition Coins earned."%[stage,runs,runs,int(result.coins_awarded)]
	player.emit_status(str(result.reason));hud.refresh();return result

func stage_sweep_available(group:int)->bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and not in_dungeon and not save_blocked and group>=0 and group<5 and player.global_position.distance_to(camps()[group])<=3.0

func can_recover_party()->bool:
	if not ready_for_play or transitioning or pending_spawn or raid_active or in_combat() or get_tree().paused or in_dungeon or save_blocked:return false
	if armoury_available():return true
	for point in points:
		if point.kind=="camp" and player.global_position.distance_to(point.global_position)<=3.0:return true
	return false

func party_needs_recovery()->bool:
	var party:=fstate as CompanionPartyState;var now:=party.effective_now()
	for id in party.active_party:
		var record:=party.creature(str(id))
		if int(record.get("health",0))<int(record.get("max_health",0)) and float(record.get("recovering_until",0))<=now:return true
	return false

func start_party_recovery()->bool:
	if not can_recover_party():return false
	var party:=fstate as CompanionPartyState;var now:=party.effective_now();var started:=false
	for id in party.active_party:
		var record:=party.creature(str(id))
		if int(record.get("health",0))<int(record.get("max_health",0)) and float(record.get("recovering_until",0))<=now:
			party.begin_recovery(str(id),now);started=started or float(party.creatures[str(id)].recovering_until)>now
	if started:
		var source:="the Sanctuary" if armoury_available() else "the Resting Fire"
		player.emit_status("Party recovery began at %s. Companions recover for 60 seconds."%source)
		save_progress(false)
	return started

func _ensure_party_followers()->void:
	while party_followers.size()>2:
		var old:PartyCompanion=party_followers.pop_back()
		if is_instance_valid(old):old.queue_free()
	while party_followers.size()<2:
		var pet:=PartyCompanion.new();pet.position=companion.global_position+Vector3(1,0,1);add_child(pet);pet.setup(player);party_followers.append(pet)

func apply_active_companion()->void:
	if not is_instance_valid(companion) or not companion is PartyCompanion or not fstate is CompanionPartyState:return
	var party:=fstate as CompanionPartyState
	if party.active_party.is_empty():party.active_party=["ember"] if party.creatures.has("ember") else party.owned_creature_ids().slice(0,1)
	if party.active_party.is_empty():return
	var lead_id:=str(party.active_party[0]);var record:=party.creature(lead_id)
	if record.is_empty():return
	(companion as PartyCompanion).configure_record(record,0,party)
	var wanted:=party.companion_summoned()
	(companion as PartyCompanion).set_summoned(wanted,wanted)
	_ensure_party_followers()
	for i in range(1,party.active_party.size()):
		var follower:=party_followers[i-1]
		var follower_record:=party.creature(str(party.active_party[i]))
		follower.configure_record(follower_record,i,party,companion)
		follower.set_summoned(wanted,wanted)
	for i in range(party.active_party.size()-1,0,-1):
		party_followers[i-1].set_summoned(wanted,wanted)
	for i in range(party.active_party.size(),3):
		if i-1<party_followers.size():party_followers[i-1].set_summoned(false,false)

func apply_party_runtime()->void:
	apply_active_companion()
	if is_instance_valid(hud):hud.refresh()

func toggle_companion_summon()->bool:
	var changed:bool=super.toggle_companion_summon()
	if changed:
		var wanted:bool=(fstate as CompanionPartyState).companion_summoned()
		for follower in party_followers:
			if is_instance_valid(follower):follower.set_summoned(wanted,wanted)
	return changed

func recall_companion()->bool:
	var changed:bool=super.recall_companion()
	if changed:
		for follower in party_followers:
			if is_instance_valid(follower):follower.set_summoned(true,true)
	return changed

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	apply_party_runtime()
	if fstate is CompanionPartyState:
		(fstate as CompanionPartyState).tick_recovery()
	hud.save_status="M22 backup recovered" if frontier_store.recovered_backup else "M22 checkpoint loaded"
	player.emit_status("M22 creature records, party formation and gear restored.")
	hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;_clear_raid_runtime();fstate.restore(CompanionPartyState.new().snapshot());tier=1;region=0;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_party_runtime();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldResourcesState).set_companion_summoned(false)
	apply_party_runtime()
	hud.refresh();save_progress(true)

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=CompanionPartySave.PARTY_VERSION
	if fstate is CompanionPartyState:(fstate as CompanionPartyState).tick_recovery()
	return data

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as CompanionPartyState).effective_now()
	var ok:bool=(frontier_store as CompanionPartySave).write_save(snapshot(),CompanionPartySave.PARTY_PATH)
	hud.save_status="M22 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=true)->bool:
	if transitioning or pending_spawn or in_combat():return false
	var store:=frontier_store as CompanionPartySave
	var data:=store.load_save(CompanionPartySave.PARTY_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(CompanionPartySave.PARTY_PATH) or FileAccess.file_exists(CompanionPartySave.PARTY_PATH+".bak")
		if FileAccess.file_exists(MissionLodgeSave.LODGE_PATH):
			var source_m21:=MissionLodgeSave.new().load_save(MissionLodgeSave.LODGE_PATH)
			var source_m20:=WorldResourcesSave.new().load_save(WorldResourcesSave.RESOURCES_PATH)
			if source_m21.is_empty() and source_m20.is_empty():save_blocked=true
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,CompanionPartySave.PARTY_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not CompanionPartySave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m20_2()->bool:
	if testing or not can_change_gear():return false
	var m21:=MissionLodgeSave.new().load_save(MissionLodgeSave.LODGE_PATH)
	if m21.is_empty():m21=MissionLodgeSave.migrate_m20_2(WorldResourcesSave.new().load_save(WorldResourcesSave.RESOURCES_PATH))
	var data:=CompanionPartySave.migrate_m21(m21)
	if data.is_empty():player.emit_status("No valid M21 or schema-202 progress found. Source save remains unchanged.");return false
	if not (frontier_store as CompanionPartySave).write_save(data,CompanionPartySave.PARTY_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func _lodge_tick()->void:
	var party:=fstate as CompanionPartyState
	var fighting:=in_combat()
	if last_combat_active and not fighting:
		var needs_rest:=false
		for id in party.active_party:
			var record:=party.creature(str(id))
			if int(record.get("health",0))<int(record.get("max_health",0)):needs_rest=true
		if needs_rest:player.emit_status("Party recovery is available at a Resting Fire or the Sanctuary.")
	last_combat_active=fighting
	super._lodge_tick()
	if party.tick_recovery():save_progress(false)

func _switch_zone(index:int,dungeon:bool,persist:bool=true)->void:
	var wanted:=companion_is_summoned()
	await super._switch_zone(index,dungeon,persist)
	if is_instance_valid(companion) and companion is PartyCompanion:
		(companion as PartyCompanion).set_summoned(wanted,wanted)
	for follower in party_followers:
		if is_instance_valid(follower):follower.set_summoned(wanted,wanted)
