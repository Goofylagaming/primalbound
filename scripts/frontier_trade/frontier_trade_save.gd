class_name FrontierTradeSave
extends FrontierHomesteadSave

const FRONTIER_TRADE_PATH := "user://m13_progress.json"
const FRONTIER_TRADE_VERSION := 13
const M13_MAX_SAVE_BYTES := 4194304

static func _base_record_valid(record: Dictionary) -> bool:
	if not record.get("buildings") is Array or record.buildings.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("removed_plots") is Array or record.removed_plots.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("villagers") is Dictionary or not record.get("stock") is Dictionary: return false
	var stock_total := 0
	for item in record.stock:
		if not item is String or item not in FrontierTradeCatalog.LOCAL_GOODS or not FrontierSave.integer(record.stock[item], 1, 1000000000000): return false
		stock_total += int(record.stock[item])
	var levels := 0
	var store_levels := 0
	var plots: Array[int] = []
	for building in record.buildings:
		if not building is Dictionary or building.size()!=3 or not HomesteadCatalog.BUILDINGS.has(building.get("kind")): return false
		if not FrontierSave.integer(building.get("plot"),0,HomesteadCatalog.PLOTS-1) or plots.has(int(building.plot)): return false
		if not FrontierSave.integer(building.get("level"),1,SettlementCatalog.MAX_LEVEL): return false
		plots.append(int(building.plot)); levels += int(building.level)
		if building.kind=="store": store_levels += int(building.level)
	if stock_total > 400 + 600 * store_levels: return false
	return levels >= 0

static func _meta_valid(map_id: int, meta: Variant, record: Dictionary) -> bool:
	if not meta is Dictionary or meta.size()!=4: return false
	if not FrontierSave.integer(meta.get("reputation"),0,1000000000): return false
	if not FrontierSave.integer(meta.get("crates"),0,FrontierTradeCatalog.MAX_CRATES): return false
	if not FrontierSave.integer(meta.get("defense"),0,3): return false
	if not meta.get("specialists") is Dictionary: return false
	var store_levels := 0
	for building in record.buildings:
		if building.kind=="store": store_levels += int(building.level)
	if int(meta.crates) > mini(FrontierTradeCatalog.MAX_CRATES,20+20*store_levels): return false
	if meta.specialists.size() > FrontierTradeCatalog.specialist_slots(int(meta.reputation)): return false
	for id in meta.specialists:
		if not id is String or not record.villagers.has(id): return false
		if str(record.villagers[id].job)!="idle": return false
		var entry: Dictionary=meta.specialists[id]
		if not entry is Dictionary or entry.size()!=2 or not entry.get("role") is String or not FrontierTradeCatalog.SPECIALISTS.has(entry.role): return false
		if not SquadSave.finite_range(entry.get("progress"),0,FrontierTradeCatalog.SPECIALIST_SECONDS) or float(entry.progress)>FrontierTradeCatalog.SPECIALIST_SECONDS: return false
	return map_id>=0

static func _route_valid(route: Variant, homesteads: Dictionary) -> bool:
	if not route is Dictionary or route.size()!=8: return false
	if not FrontierSave.integer(route.get("source"),0,FrontierHomesteadCatalog.HOMESTEADS-1): return false
	if not FrontierSave.integer(route.get("dest"),0,FrontierHomesteadCatalog.HOMESTEADS-1) or int(route.dest)==int(route.source): return false
	if not homesteads.has(str(int(route.source))) or not homesteads.has(str(int(route.dest))): return false
	if not route.get("item") is String or str(route.item) not in FrontierTradeCatalog.ROUTE_GOODS: return false
	if not FrontierSave.integer(route.get("amount"),1,100): return false
	if not route.get("phase") is String or str(route.phase) not in ["loading","transit"]: return false
	if not route.get("enabled") is bool: return false
	if not FrontierSave.integer(route.get("cargo"),0,int(route.amount)): return false
	var max_progress:=FrontierTradeCatalog.ROUTE_LOAD_SECONDS if route.phase=="loading" else FrontierTradeCatalog.route_seconds(int(route.source),int(route.dest))
	if not SquadSave.finite_range(route.get("progress"),0,max_progress) or float(route.progress)>max_progress: return false
	if route.phase=="loading" and int(route.cargo)!=0: return false
	if route.phase=="transit" and int(route.cargo)<1: return false
	return true

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version")!=FRONTIER_TRADE_VERSION or not data.get("state") is Dictionary: return false
	var state:=data.state as Dictionary
	if not state.get("homesteads") is Dictionary or state.homesteads.is_empty(): return false
	if not state.get("settlement_meta") is Dictionary or state.settlement_meta.size()!=state.homesteads.size(): return false
	if not state.get("trade_routes") is Array or state.trade_routes.size()>FrontierTradeCatalog.MAX_ROUTES: return false
	for key in state.homesteads:
		if not key is String or not key.is_valid_int() or not state.settlement_meta.has(key): return false
		var map_id: int=key.to_int()
		if map_id<0 or map_id>=FrontierHomesteadCatalog.HOMESTEADS: return false
		var record:=state.homesteads[key] as Dictionary
		if not _base_record_valid(record) or not _meta_valid(map_id,state.settlement_meta[key],record): return false
	for route in state.trade_routes:
		if not _route_valid(route,state.homesteads): return false
	# Reuse strict M12 validation after removing M13 fields and River Reed, which M12 did not list as local stock.
	var base:=data.duplicate(true) as Dictionary
	base.version=FrontierHomesteadSave.FRONTIER_HOME_VERSION
	base.state.erase("settlement_meta");base.state.erase("trade_routes")
	for key in base.state.homesteads:
		(base.state.homesteads[key].stock as Dictionary).erase("River Reed")
	(base.state.village_stock as Dictionary).erase("River Reed")
	return FrontierHomesteadSave.valid(base)

static func _baseline_meta(record: Dictionary) -> Dictionary:
	var points: int=record.villagers.size()*3
	var store_levels:=0
	for b in record.buildings:
		points+=int(b.get("level",1))*8
		if b.kind=="store":store_levels+=int(b.level)
	return {"reputation":points,"crates":0,"specialists":{},"defense":0}

static func migrate_m12(data: Dictionary) -> Dictionary:
	if not FrontierHomesteadSave.valid(data): return {}
	var result:=data.duplicate(true)
	result.version=FRONTIER_TRADE_VERSION
	result.state.settlement_meta={}
	for key in result.state.homesteads:
		result.state.settlement_meta[key]=_baseline_meta(result.state.homesteads[key])
	result.state.trade_routes=[]
	return result if valid(result) else {}

func _read(path: String) -> Dictionary:
	var file:=FileAccess.open(path,FileAccess.READ)
	if file==null:return {}
	if file.get_length()>M13_MAX_SAVE_BYTES:file.close();return {}
	var json:=JSON.new();var error:=json.parse(file.get_as_text());file.close()
	if error!=OK or not FrontierTradeSave.valid(json.data):return {}
	var normalized:=json.data as Dictionary
	for key in ["active_homestead","loot_seed","loot_rolls","loot_coins","loose_saddles","coins","pack_level","weapon_level","armour_level","frontier","bond_xp","quest"]:
		normalized.state[key]=int(normalized.state[key])
	for key in ["village_stock","loot_materials","loot_equipment","inventory","bank","xp","companion_xp","gear","gear_mail"]:
		for item in normalized.state[key]: normalized.state[key][item]=int(normalized.state[key][item])
	for key in ["visited","landmarks","dungeon_claims","map_visits","map_landmarks","map_dungeons","tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i]=int(normalized.state[key][i])
	for building in normalized.state.buildings:
		building.plot=int(building.plot);building.level=int(building.level)
	for i in range(normalized.state.removed_plots.size()):normalized.state.removed_plots[i]=int(normalized.state.removed_plots[i])
	for resident in normalized.state.villagers.values():resident.progress=float(resident.progress)
	for key in normalized.state.homesteads:
		var record:=normalized.state.homesteads[key] as Dictionary
		for item in record.stock:record.stock[item]=int(record.stock[item])
		for building in record.buildings:building.plot=int(building.plot);building.level=int(building.level)
		for resident in record.villagers.values():resident.progress=float(resident.progress)
		var meta:=normalized.state.settlement_meta[key] as Dictionary
		meta.reputation=int(meta.reputation);meta.crates=int(meta.crates);meta.defense=int(meta.defense)
		for specialist in meta.specialists.values():specialist.progress=float(specialist.progress)
	for route in normalized.state.trade_routes:
		route.source=int(route.source);route.dest=int(route.dest);route.amount=int(route.amount);route.cargo=int(route.cargo);route.progress=float(route.progress)
	normalized.version=int(normalized.version);normalized.region=int(normalized.region);normalized.tier=int(normalized.tier)
	return normalized

func load_save(path: String=FRONTIER_TRADE_PATH) -> Dictionary:
	recovered_backup=false;last_error=""
	var data:=_read(path)
	if data.is_empty():data=_read(path+".bak");recovered_backup=not data.is_empty()
	if data.is_empty():last_error="No valid M13 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary,path: String=FRONTIER_TRADE_PATH) -> bool:
	last_error=""
	if not FrontierTradeSave.valid(data):last_error="Invalid M13 save rejected.";return false
	var temp:=path+".tmp";var file:=FileAccess.open(temp,FileAccess.WRITE)
	if file==null:last_error="Cannot write save. Check disk space and permissions.";return false
	file.store_string(JSON.stringify(data,"",true,true));file.flush();var error:=file.get_error();file.close()
	if error!=OK or _read(temp).is_empty():last_error="Save verification failed; previous save retained.";return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve save backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace save; previous save retained.";return false
	return true
