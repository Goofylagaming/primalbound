class_name ProfessionWorld
extends "res://scripts/training_grounds/training_world.gd"

func _make_mission_state()->MissionLodgeState:return ProfessionState.new()
func _make_mission_save()->MissionLodgeSave:return ProfessionSave.new()
func _make_mission_hud()->MissionLodgeHUD:return ProfessionHUD.new()

func _ready()->void:
	name="PrimalboundWorldProfessions"
	super._ready()

func _build_zone()->void:
	super._build_zone()
	if in_dungeon:return
	var biome:=str(ExpeditionCatalog.palette(region).get("kind",""))
	var site:=ProfessionCatalog.site_for_map(tier,biome)
	if site.is_empty():return
	_add_profession_site(site,ExpeditionCatalog.map_id(tier,region))

func _add_profession_site(site:Dictionary,map_id:int)->void:
	var candidates:Array[Vector3]=[]
	if str(site.resource)=="river-reed":
		for index in range(3):
			var position:=_wet_position(map_id+index*17)
			if position==Vector3.INF:return
			candidates.append(position)
			_add_profession_node(site,map_id,index,position)
		return
	var rng:=RandomNumberGenerator.new();rng.seed=202800+map_id*7919+str(site.get("hotspot","")).hash()
	for attempt in range(400):
		candidates.clear()
		var center:=Vector3(rng.randf_range(-76,76),0,rng.randf_range(-76,76))
		for index in range(3):
			var angle:=float(index)*TAU/3.0+float(map_id%7)*0.11
			var position:=center+Vector3(cos(angle)*4.1,0,sin(angle)*4.1)
			if placement_clear(position):candidates.append(position)
		if candidates.size()==3:break
	if candidates.size()!=3:return
	for index in range(3):_add_profession_node(site,map_id,index,candidates[index])

func _add_profession_node(site:Dictionary,map_id:int,index:int,position:Vector3)->void:
	var definition:=WorldResourceCatalog.definition(str(site.resource))
	if definition.is_empty():return
	var node:=PersistentResourceNode.new()
	node.name="M28_%s_%d"%[str(site.get("name","Site")).replace(" ",""),index]
	node.node_id="m28_%s_%d"%[str(site.get("key","")),index]
	node.resource_id=str(site.resource);node.resource_name=str(definition.inventory_item)
	node.skill=str(site.skill);node.display_name=str(site.name)
	node.site_id=str(site.hotspot);node.hotspot_id=node.site_id
	node.site_required_skill=node.skill;node.site_required_level=int(site.required);node.site_base_yield=int(site.yield)
	node.fossil_visual=node.skill=="Fossil Excavation"
	node.position=position;node.map_key=WorldResourceCatalog.key(tier,region)
	node.resource_state=fstate as WorldResourcesState;node.adventure=self
	zone_root.add_child(node);resources.append(node)
	if not hotspot_nodes.has(node.site_id):hotspot_nodes[node.site_id]=[]
	hotspot_nodes[node.site_id].append(node)

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=ProfessionSave.PROFESSION_VERSION;return data

func save_progress(manual:bool=true)->bool:
	if training_session_active:return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as ProfessionState).effective_now()
	var ok:bool=(frontier_store as ProfessionSave).write_save(snapshot(),ProfessionSave.PROFESSION_PATH)
	hud.save_status="M28 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=false)->bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:return false
	var store:=frontier_store as ProfessionSave
	var data:=store.load_save(ProfessionSave.PROFESSION_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(ProfessionSave.PROFESSION_PATH) or FileAccess.file_exists(ProfessionSave.PROFESSION_PATH+".bak") or FileAccess.file_exists(GrowthSave.GROWTH_PATH) or FileAccess.file_exists(GrowthSave.GROWTH_PATH+".bak") or FileAccess.file_exists(MutantSave.MUTANT_PATH) or FileAccess.file_exists(MutantSave.MUTANT_PATH+".bak")
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,ProfessionSave.PROFESSION_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false;return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not ProfessionSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active:return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	hud.save_status="M28 backup recovered" if frontier_store.recovered_backup else "M28 Professions loaded"
	player.emit_status(hud.save_status+" / skill levels, field mastery and inherited progress restored.")
	hud.refresh()

func workshop_collect(index:int)->bool:
	if not can_change_gear() or not service_near("smith"):
		player.emit_status("Approach the physical Workbench to collect completed work.");return false
	var state:=fstate as ProfessionState;var before:=state.snapshot()
	var ok:=state.collect_workshop(index)
	player.emit_status(state.last_result);_refresh_workshop_board()
	if ok and not save_progress(false):
		state.restore(before);ok=false;state.last_result="Save failed; completed work and mastery were rolled back. "+frontier_store.last_error
		player.emit_status(state.last_result);_refresh_workshop_board()
	return ok

