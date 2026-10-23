class_name FrontierSiegeSave
extends FrontierTradeSave

const FRONTIER_SIEGE_PATH := "user://m14_progress.json"
const FRONTIER_SIEGE_VERSION := 14
const M14_MAX_SAVE_BYTES := 6291456

static func _record_valid(record: Variant) -> bool:
	if not record is Dictionary or record.size() != 5: return false
	if not FrontierSave.integer(record.get("storage_bonus"), 0, FrontierSiegeCatalog.STORAGE_STEP * FrontierSiegeCatalog.MAX_STORAGE_UPGRADES): return false
	if int(record.storage_bonus) % FrontierSiegeCatalog.STORAGE_STEP != 0: return false
	if not record.get("buildings") is Array or record.buildings.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("removed_plots") is Array or record.removed_plots.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("villagers") is Dictionary or not record.get("stock") is Dictionary: return false
	var plots:Array[int]=[]; var counts:Dictionary={}; var levels:Dictionary={}
	for building in record.buildings:
		if not building is Dictionary or building.size()!=3 or not building.get("kind") is String or not HomesteadCatalog.BUILDINGS.has(building.kind): return false
		if not FrontierSave.integer(building.get("plot"),0,HomesteadCatalog.PLOTS-1) or plots.has(int(building.plot)): return false
		if not FrontierSave.integer(building.get("level"),1,SettlementCatalog.MAX_LEVEL): return false
		plots.append(int(building.plot)); counts[building.kind]=int(counts.get(building.kind,0))+1; levels[building.kind]=int(levels.get(building.kind,0))+int(building.level)
		if int(counts[building.kind])>int(HomesteadCatalog.BUILDINGS[building.kind].limit): return false
	if not record.buildings.is_empty() and int(counts.get("home",0))!=1: return false
	var removed:Array[int]=[]
	for plot in record.removed_plots:
		if not FrontierSave.integer(plot,0,HomesteadCatalog.PLOTS-1) or removed.has(int(plot)) or plots.has(int(plot)): return false
		removed.append(int(plot))
	if record.stock.size()>FrontierTradeCatalog.LOCAL_GOODS.size(): return false
	var stock_total:=0
	for item in record.stock:
		if not item is String or item not in FrontierTradeCatalog.LOCAL_GOODS or not FrontierSave.integer(record.stock[item],1,1000000000000): return false
		stock_total+=int(record.stock[item])
	var capacity:=400+600*int(levels.get("store",0))+int(record.storage_bonus)
	if stock_total>capacity:return false
	var beds:=mini(SettlementCatalog.PEOPLE.size(),2*(int(levels.get("home",0))+int(levels.get("cottage",0))))
	if record.villagers.size()>beds:return false
	var jobs:Dictionary={}
	for id in record.villagers:
		if not id is String or not SettlementCatalog.PEOPLE.has(id): return false
		var resident:Variant=record.villagers[id]
		if not resident is Dictionary or resident.size()!=2 or not resident.get("job") is String or not HomesteadCatalog.JOBS.has(resident.job): return false
		if not SquadSave.finite_range(resident.get("progress"),0,HomesteadCatalog.WORK_SECONDS) or float(resident.progress)>=HomesteadCatalog.WORK_SECONDS:return false
		if resident.job=="idle" and float(resident.progress)!=0:return false
		jobs[resident.job]=int(jobs.get(resident.job,0))+1
	for job in jobs:
		if job!="idle" and int(jobs[job])>2*int(levels.get(HomesteadCatalog.JOBS[job].building,0)):return false
	return true

static func _siege_valid(map_id:int, siege:Variant, record:Dictionary, trade_meta:Dictionary)->bool:
	if not siege is Dictionary or siege.size()!=4:return false
	if not SquadSave.finite_range(siege.get("raid_clock"),0,FrontierSiegeCatalog.RAID_MAX_SECONDS) or float(siege.raid_clock)>FrontierSiegeCatalog.RAID_MAX_SECONDS:return false
	if not FrontierSave.integer(siege.get("raid_wins"),0,1000000000) or not FrontierSave.integer(siege.get("raid_losses"),0,1000000000):return false
	if not siege.get("guards") is Array:return false
	var max_guards:=FrontierSiegeCatalog.guard_capacity(int(trade_meta.defense))
	if siege.guards.size()>max_guards:return false
	var seen:Array[String]=[]
	for id in siege.guards:
		if not id is String or seen.has(id) or not record.villagers.has(id):return false
		seen.append(id)
		if str(record.villagers[id].job)!="idle":return false
		if (trade_meta.specialists as Dictionary).has(id):return false
	return map_id>=0

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=FRONTIER_SIEGE_VERSION or not data.get("state") is Dictionary:return false
	var state:=data.state as Dictionary
	if not FrontierSave.integer(state.get("active_homestead"),0,FrontierHomesteadCatalog.HOMESTEADS-1):return false
	if not state.get("homesteads") is Dictionary or state.homesteads.is_empty() or state.homesteads.size()>FrontierHomesteadCatalog.HOMESTEADS:return false
	if not state.get("settlement_meta") is Dictionary or state.settlement_meta.size()!=state.homesteads.size():return false
	if not state.get("siege_meta") is Dictionary or state.siege_meta.size()!=state.homesteads.size():return false
	if not state.get("trade_routes") is Array or state.trade_routes.size()>FrontierTradeCatalog.MAX_ROUTES:return false
	for key in state.homesteads:
		if not key is String or not key.is_valid_int() or not state.settlement_meta.has(key) or not state.siege_meta.has(key):return false
		var map_id: int=key.to_int(); if map_id<0 or map_id>=FrontierHomesteadCatalog.HOMESTEADS:return false
		var record:=state.homesteads[key] as Dictionary
		if not _record_valid(record):return false
		if not FrontierTradeSave._meta_valid(map_id,state.settlement_meta[key],record):return false
		if not _siege_valid(map_id,state.siege_meta[key],record,state.settlement_meta[key]):return false
	for route in state.trade_routes:
		if not FrontierTradeSave._route_valid(route,state.homesteads):return false
	var active_key:=str(int(state.active_homestead)); if not state.homesteads.has(active_key):return false
	var active:=state.homesteads[active_key] as Dictionary
	if active.buildings!=state.get("buildings") or active.removed_plots!=state.get("removed_plots") or active.villagers!=state.get("villagers") or active.stock!=state.get("village_stock"):return false
	# Reuse the complete M13 validator for campaign, gear, mounts, loot, routes and trade metadata.
	# M14 validates expanded local stock above, so sanitize only stock/capacity extensions for the older validator.
	var base:=data.duplicate(true) as Dictionary
	base.version=FrontierTradeSave.FRONTIER_TRADE_VERSION
	base.state.erase("siege_meta")
	for key in base.state.homesteads:
		var old_record:=base.state.homesteads[key] as Dictionary
		old_record.erase("storage_bonus");old_record.stock={}
	base.state.village_stock={}
	return FrontierTradeSave.valid(base)

static func migrate_m13(data:Dictionary)->Dictionary:
	if not FrontierTradeSave.valid(data):return {}
	var result:=data.duplicate(true);result.version=FRONTIER_SIEGE_VERSION;result.state.siege_meta={}
	for key in result.state.homesteads:
		(result.state.homesteads[key] as Dictionary).storage_bonus=0
		result.state.siege_meta[key]={"raid_clock":0.0,"raid_wins":0,"raid_losses":0,"guards":[]}
	return result if valid(result) else {}

func _read(path:String)->Dictionary:
	var file:=FileAccess.open(path,FileAccess.READ);if file==null:return {}
	if file.get_length()>M14_MAX_SAVE_BYTES:file.close();return {}
	var json:=JSON.new();var error:=json.parse(file.get_as_text());file.close()
	if error!=OK or not FrontierSiegeSave.valid(json.data):return {}
	var normalized:=json.data as Dictionary
	for key in ["active_homestead","loot_seed","loot_rolls","loot_coins","loose_saddles","coins","pack_level","weapon_level","armour_level","frontier","bond_xp","quest"]:normalized.state[key]=int(normalized.state[key])
	for key in ["village_stock","loot_materials","loot_equipment","inventory","bank","xp","companion_xp","gear","gear_mail"]:
		for item in normalized.state[key]:normalized.state[key][item]=int(normalized.state[key][item])
	for key in ["visited","landmarks","dungeon_claims","map_visits","map_landmarks","map_dungeons","tier_claims"]:
		for i in range(normalized.state[key].size()):normalized.state[key][i]=int(normalized.state[key][i])
	for key in normalized.state.homesteads:
		var record:=normalized.state.homesteads[key] as Dictionary;record.storage_bonus=int(record.storage_bonus)
		for item in record.stock:record.stock[item]=int(record.stock[item])
		for building in record.buildings:building.plot=int(building.plot);building.level=int(building.level)
		for resident in record.villagers.values():resident.progress=float(resident.progress)
		var meta:=normalized.state.settlement_meta[key] as Dictionary;meta.reputation=int(meta.reputation);meta.crates=int(meta.crates);meta.defense=int(meta.defense)
		for specialist in meta.specialists.values():specialist.progress=float(specialist.progress)
		var siege:=normalized.state.siege_meta[key] as Dictionary;siege.raid_clock=float(siege.raid_clock);siege.raid_wins=int(siege.raid_wins);siege.raid_losses=int(siege.raid_losses)
	for building in normalized.state.buildings:building.plot=int(building.plot);building.level=int(building.level)
	for i in range(normalized.state.removed_plots.size()):normalized.state.removed_plots[i]=int(normalized.state.removed_plots[i])
	for resident in normalized.state.villagers.values():resident.progress=float(resident.progress)
	for route in normalized.state.trade_routes:route.source=int(route.source);route.dest=int(route.dest);route.amount=int(route.amount);route.cargo=int(route.cargo);route.progress=float(route.progress)
	normalized.version=int(normalized.version);normalized.region=int(normalized.region);normalized.tier=int(normalized.tier)
	return normalized

func load_save(path:String=FRONTIER_SIEGE_PATH)->Dictionary:
	recovered_backup=false;last_error="";var data:=_read(path)
	if data.is_empty():data=_read(path+".bak");recovered_backup=not data.is_empty()
	if data.is_empty():last_error="No valid M14 save found; no progress was overwritten."
	return data

func write_save(data:Dictionary,path:String=FRONTIER_SIEGE_PATH)->bool:
	last_error=""
	if not FrontierSiegeSave.valid(data):last_error="Invalid M14 save rejected.";return false
	var temp:=path+".tmp";var file:=FileAccess.open(temp,FileAccess.WRITE)
	if file==null:last_error="Cannot write save. Check disk space and permissions.";return false
	file.store_string(JSON.stringify(data,"",true,true));file.flush();var error:=file.get_error();file.close()
	if error!=OK or _read(temp).is_empty():last_error="Save verification failed; previous save retained.";return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve save backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace save; previous save retained.";return false
	return true
