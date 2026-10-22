extends Node
var checks:=0
var failures: Array[String]=[]
var world: Node
const TEST_PATH:="user://m10_roundtrip_test.json"
const OLD_PATH:="user://m10_import_source_test.json"
const IMPORT_PATH:="user://m10_import_destination_test.json"

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var timer:=Timer.new();timer.wait_time=90;timer.one_shot=true;timer.process_mode=Node.PROCESS_MODE_ALWAYS
	timer.timeout.connect(func(): push_error("FAIL: M10 watchdog expired");get_tree().quit(1))
	add_child(timer);timer.start();call_deferred("run")

func check(ok: bool,message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else: failures.append(message);push_error("FAIL: "+message)
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func key(code: int,pressed: bool=true) -> void:
	var e:=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.pressed=pressed
	get_tree().root.push_input(e,true)
func tap(code: int) -> void:
	key(code);key(code,false)
func click(button: Control) -> void:
	var point:=button.get_global_rect().get_center()
	for pressed in [true,false]:
		var e:=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;e.position=point;e.global_position=point
		e.button_mask=MOUSE_BUTTON_MASK_LEFT if pressed else 0
		get_tree().root.push_input(e,true)
func clean(path: String) -> void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
func envelope(s: RidingState,version: int=10) -> Dictionary:
	return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-49,0.3,45],"state":s.snapshot()}
func funded() -> HomesteadState:
	var s:=HomesteadState.new();s.coins=1000;s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500}
	return s

func unit_tests() -> void:
	var s:=HomesteadState.new()
	check(HomesteadSave.valid(envelope(s)),"fresh M10 state validates with one starter building stockpile")
	check(s.beds()==0 and s.villagers.is_empty() and s.stock_used()==76,"new village begins with materials but no free houses or residents")
	var before:=s.snapshot()
	check(not s.recruit("Rowan") and before==s.snapshot(),"recruitment without housing is atomic")
	check(not s.build(0,"quarry") and before==s.snapshot(),"a personal house is required before workplaces")
	for bad in [-1,10,0.5,"0"]:
		check(not s.build(bad,"home") and before==s.snapshot(),"invalid building plot rejected: "+str(bad))
	check(not s.build(0,"castle") and before==s.snapshot(),"unknown building cannot spend resources")
	check(s.build(0,"home") and s.beds()==2,"home construction creates two resident beds")
	check(int(s.village_stock.Mosswood)==20 and int(s.village_stock["Mosswood Fibre"])==16 and int(s.village_stock.Flint)==14,"house costs are spent exactly once")
	before=s.snapshot()
	check(not s.build(0,"home") and before==s.snapshot(),"occupied plot cannot be built twice")
	check(not s.build(1,"home") and before==s.snapshot(),"one personal house maximum")
	check(s.build(1,"lumber"),"starter stock supports a first gathering camp")
	check(s.recruit("Rowan") and s.coins==55,"first recruited villager costs 25 coins")
	before=s.snapshot()
	check(not s.recruit("Rowan") and before==s.snapshot(),"same resident cannot be bought twice")
	check(not s.assign_job("Rowan","foraging") and before==s.snapshot(),"job assignment requires a matching workplace")
	check(s.assign_job("Rowan","logging"),"logger job can be assigned")
	var wood:=int(s.village_stock.Mosswood)
	s.tick_village(29)
	check(int(s.village_stock.Mosswood)==wood and float(s.villagers.Rowan.progress)==29,"worker cannot produce before a full work cycle")
	s.tick_village(1)
	check(int(s.village_stock.Mosswood)==wood+2 and float(s.villagers.Rowan.progress)==0,"30 seconds produces exactly two wood")
	s.tick_village(75)
	check(int(s.village_stock.Mosswood)==wood+6 and float(s.villagers.Rowan.progress)==15,"multiple cycles preserve fractional progress")
	before=s.snapshot()
	check(not s.assign_job("Rowan","logging") and s.snapshot()==before,"reselecting current job preserves accrued work")
	check(not s.demolish(1) and s.snapshot()==before,"assigned workplace cannot be demolished")
	check(not s.demolish(0) and s.snapshot()==before,"occupied home cannot be demolished")
	check(s.assign_job("Rowan","idle") and float(s.villagers.Rowan.progress)==0,"changing jobs resets only that villager's work cycle")
	check(s.demolish(1) and s.building_at(1).is_empty(),"unassigned workplace can be removed with a material refund")
	before=s.snapshot();s.tick_village(-1);s.tick_village(INF);s.tick_village(NAN)
	check(s.snapshot()==before,"invalid worker deltas cannot generate resources")
	check(not s.recruit("Unknown") and s.snapshot()==before,"unknown recruit rejected")
	s=funded()
	check(s.build(0,"home") and s.build(1,"cottage") and s.build(2,"cottage") and s.beds()==6,"housing grows to six recruitable residents")
	check(s.build(3,"lumber") and s.build(4,"garden") and s.build(5,"quarry") and s.build(6,"store"),"all starter building types construct using stock then bank")
	check(s.stock_capacity()==1000,"storehouse increases shared stock capacity by 600")
	for id in HomesteadCatalog.PEOPLE: check(s.recruit(id),"recruit supported resident "+id)
	for i in range(6): check(s.assign_job(HomesteadCatalog.PEOPLE[i],["logging","foraging","quarrying"][i/2]),"assign worker to available job slot")
	before=s.snapshot()
	check(not s.assign_job("Jory","logging") and before==s.snapshot(),"third logger cannot occupy a two-slot camp")
	check(not s.demolish(1) and before==s.snapshot(),"occupied cottage beds cannot be removed")
	s.village_stock={"Mosswood":998}
	s.tick_village(30)
	check(s.stock_used()==1000,"production stops at storage capacity without overflow")
	before=s.snapshot();s.tick_village(300)
	check(before==s.snapshot(),"full stockpile pauses all workers with no deferred backlog")
	check(not s.demolish(6),"storehouse removal refuses over-capacity stock")
	s.inventory={}
	check(s.transfer_stock("Mosswood",10,false) and s.count("Mosswood")==10,"stock withdrawal reaches material pack")
	check(s.transfer_stock("Mosswood",10,true) and s.count("Mosswood")==0,"deposit returns carried materials")
	before=s.snapshot()
	check(not s.transfer_stock("Flint",1,false) and s.snapshot()==before,"missing stock cannot underflow")
	check(not s.transfer_stock("Mosswood",-1,false) and s.snapshot()==before,"negative transfer is rejected")
	check(HomesteadSave.valid(envelope(s)),"fully populated working village passes strict save validation")
	for kind in HomesteadCatalog.TABLES:
		var tally: Array=[0,0,0,0,0]
		for n in range(100): tally[HomesteadCatalog.bonus_index(kind,n)]+=1
		check(tally==HomesteadCatalog.TABLES[kind],"loot table exact percent boundaries: "+kind)
		check(HomesteadCatalog.bonus_index(kind,-1)==-1 and HomesteadCatalog.bonus_index(kind,100)==-1,"invalid loot percentile rejected: "+kind)
	var drops: Dictionary={}
	var valid_drops:=true
	for n in range(1000):
		var d:=HomesteadCatalog.roll(12345,n,1,0,false,false,1)
		drops[int(d.bonus)]=int(drops.get(int(d.bonus),0))+1
		if not str(d.gear).is_empty() and not str(d.gear).begins_with("scout_"): valid_drops=false
	check(valid_drops and drops.size()==4,"ordinary loot produces all four categories without unearned gear sets")
	check(int(drops.get(3,0))>20 and int(drops.get(3,0))<90,"deterministic sample has a plausible five-percent equipment frequency")
	check(HomesteadCatalog.roll(5,8,3,1,true,true,1001)==HomesteadCatalog.roll(5,8,3,1,true,true,1001),"same saved seed and counter produce the same next roll")
	s=HomesteadState.new();s.loot_seed=42
	s.inventory={"Flint":s.capacity()};s.coins=FrontierState.MONEY_LIMIT
	s.loot_materials={"Mosswood":7};s.loot_coins=20
	before=s.snapshot()
	check(s.collect_loot()==0 and s.snapshot()==before,"full pack and wallet retain waiting loot exactly")
	s.inventory={};s.coins-=20
	check(s.collect_loot()==27 and s.count("Mosswood")==7 and s.loot_coins==0,"clearing space allows exact later reward collection")
	var roll_count:=s.loot_rolls
	check(s.award_random_loot(2,0,true,false).is_empty() and s.loot_rolls==roll_count,"touring an unearned tier cannot roll loot")
	var saved:=s.snapshot();var drop:=s.award_random_loot(1,0,false,false)
	s.restore(saved)
	check(drop==s.award_random_loot(1,0,false,false),"restoring a checkpoint does not reroll its next identical kill")
	s.gear={"scout_sword":60};s.loadout={"main":"scout_sword","off":"","head":"","chest":"","hands":"","legs":"","boots":""};s.gear_mail={"scout_sword":10000}
	s.favourites=[]
	check(not s.obtain("bone_sword") and s.loot_equipment.get("bone_sword",0)==1,"extreme equipment-mail overflow remains recoverable rather than corrupting saves")
	check(HomesteadSave.valid(envelope(s)),"overflow checkpoint is still valid")
	var good:=envelope(funded())
	for corruption in ["missing","unknown_building","duplicate_plot","no_house","too_many_homes","over_stock","unknown_item","negative_loot","fractional_seed","unknown_recruit","no_beds","no_workplace","bad_timer","long_history"]:
		var bad:=good.duplicate(true)
		match corruption:
			"missing": bad.state.erase("loot_seed")
			"unknown_building": bad.state.buildings=[{"plot":0,"kind":"castle"}]
			"duplicate_plot": bad.state.buildings=[{"plot":0,"kind":"home"},{"plot":0,"kind":"garden"}]
			"no_house": bad.state.buildings=[{"plot":0,"kind":"garden"}]
			"too_many_homes": bad.state.buildings=[{"plot":0,"kind":"home"},{"plot":1,"kind":"home"}]
			"over_stock": bad.state.village_stock={"Mosswood":401}
			"unknown_item": bad.state.loot_materials={"Unknown":1}
			"negative_loot": bad.state.loot_coins=-1
			"fractional_seed": bad.state.loot_seed=1.5
			"unknown_recruit": bad.state.villagers={"Unknown":{"job":"idle","progress":0}}
			"no_beds": bad.state.villagers={"Rowan":{"job":"idle","progress":0}}
			"no_workplace": bad.state.buildings=[{"plot":0,"kind":"home"}];bad.state.villagers={"Rowan":{"job":"logging","progress":0}}
			"bad_timer": bad.state.buildings=[{"plot":0,"kind":"home"}];bad.state.villagers={"Rowan":{"job":"idle","progress":30}}
			"long_history": bad.state.loot_history=["x".repeat(301)]
		check(not HomesteadSave.valid(bad),"malformed village save rejected: "+corruption)
	var old:=envelope(RidingState.new(),9);var original:=old.duplicate(true)
	var migrated:=HomesteadSave.migrate_m9(old)
	check(HomesteadSave.valid(migrated) and old==original,"M9 import creates valid M10 data without mutating its source")
	for field in old.state: check(migrated.state[field]==old.state[field],"M9 import preserves "+field)
	check(migrated.state.village_stock==HomesteadCatalog.STARTER_STOCK and migrated.state.buildings==[],"import grants starter stock only, not free completed buildings")
	check(HomesteadSave.migrate_m9({}).is_empty(),"invalid prior checkpoint cannot be imported")

func place(position: Vector3) -> void:
	world._end_ride(world.player.global_position);world.close_companion_menu()
	world.hud.modal.hide();world.hud.atlas_panel.hide();world.hud.gear_panel.hide()
	world.player.cancel_action()
	world.player.global_position=WorldNavigation.nearest(world.player,position)+Vector3(0,0.1,0)
	world.companion.global_position=WorldNavigation.nearest(world.player,position+Vector3(2,0,0))+Vector3(0,0.1,0)
	world.player.velocity=Vector3.ZERO;world.companion.velocity=Vector3.ZERO
	world.camera_controller.setup(world.player)
	await frames(6)

func wait_zone() -> void:
	for _i in range(800):
		await frames(1)
		if not world.transitioning and not world.village_refresh_queued: return
	check(false,"zone rebuild finished within bound")

func run() -> void:
	print("[Primalbound World] M10 homestead regression")
	unit_tests()
	world=load("res://scenes/homestead.tscn").instantiate();add_child(world)
	for _i in range(800):
		await frames(1)
		if world.ready_for_play: break
	check(world.ready_for_play and world.testing,"M10 boots without loading or overwriting real progress")
	if not world.ready_for_play: get_tree().quit(1);return
	check(world.player is RidingPlayer and world.companion is RidingCompanion,"WASD and mount controllers retained in new scene")
	var board: FrontierPoint
	for point in world.points:
		if point.kind=="village": board=point
	check(board!=null,"physical village board exists in Tier 1 Mosswatch")
	var before: Dictionary=world.fstate.snapshot()
	check(not world.village_action("build","home",0) and before==world.fstate.snapshot(),"remote construction cannot spend materials")
	await place(HomesteadCatalog.BOARD+Vector3(0,0,-2))
	tap(KEY_B);await frames(3)
	check(world.hud.modal.visible and world.hud.village_active,"physical B key opens village management")
	check(not world.hud.build_button.disabled,"starter materials enable first house at the board")
	var start: Vector3=world.player.global_position
	key(KEY_W);await frames(15);key(KEY_W,false)
	print("  INFO menu movement delta: ",world.player.global_position-start," held=",world.player.travel_input.held)
	check(Vector2(world.player.global_position.x-start.x,world.player.global_position.z-start.z).length()<0.05 and world.player.travel_input.held.is_empty(),"village menu blocks WASD movement")
	click(world.hud.build_button);await wait_zone();await frames(5)
	check(world.fstate.building_count("home")==1,"mouse Build spends materials and places first house")
	check(world.hud.village_active and world.hud.modal.visible and world.village_near(),"construction returns to a safe board position with controls restored")
	var home_rest: FrontierPoint
	for point in world.points:
		if point.display_name=="Your Hearth / Rest & Heal": home_rest=point
	check(home_rest!=null,"player house has a physical resting interaction")
	world.hud.modal.hide()
	var entrance:=HomesteadCatalog.plot_position(0)+Vector3(0,0,5)
	await place(entrance)
	world.player.set_destination(home_rest.global_position+Vector3(0,0,1.5))
	await frames(220)
	check(world.player.global_position.distance_to(home_rest.global_position)<2.8,"explorer actually walks through the house doorway")
	world.player.health=40;home_rest.interact(world.player)
	check(world.player.health==100,"resting in constructed home restores health")
	await place(HomesteadCatalog.BOARD+Vector3(0,0,-2))
	check(world.village_action("build","lumber",1),"world builds logging workplace")
	await wait_zone()
	check(world.village_action("recruit","Rowan"),"world recruits a resident after housing exists")
	await wait_zone()
	check(world.zone_root.find_children("ResidentRowan","Node3D",true,false).size()==1,"recruited person appears in the 3D village")
	check(world.village_action("assign","Rowan:logging"),"world assigns a resident to gathering")
	world.hud.modal.hide()
	world.fstate.villagers.Rowan.progress=29.8
	var wood: int=world.fstate.village_stock.Mosswood
	await frames(25)
	check(int(world.fstate.village_stock.Mosswood)==wood+2,"live simulation produces worker materials without clicking a gather button")
	var progress: float=world.fstate.villagers.Rowan.progress
	get_tree().paused=true;await frames(20)
	check(float(world.fstate.villagers.Rowan.progress)==progress,"pause freezes worker production")
	get_tree().paused=false
	check(world.request_travel(2,3),"ordinary atlas travel remains available")
	await wait_zone()
	world.fstate.villagers.Rowan.progress=29.8;wood=world.fstate.village_stock.Mosswood
	await frames(25)
	check(int(world.fstate.village_stock.Mosswood)==wood+2,"workers continue gathering while explorer visits another tier")
	before=world.fstate.snapshot()
	check(not world.village_action("build","quarry",2) and world.fstate.buildings==before.buildings,"remote tier cannot construct at the wrong map")
	world.request_travel(1,0);await wait_zone()
	await place(Vector3(-49,0,45))
	tap(KEY_F);await frames(5)
	world.request_mount_action("attach");await frames(5)
	world.request_mount_action("ride");await frames(6)
	check(world.is_riding(),"M10 village HUD still supports F saddle and mount interaction")
	before=world.fstate.snapshot()
	check(not world.village_action("recruit","Mira") and before.buildings==world.fstate.buildings,"mounted management rejects spending without dismounting")
	var mount_start: Vector3=world.companion.global_position
	key(KEY_W);await frames(20);key(KEY_W,false);await frames(4)
	check(world.companion.global_position.distance_to(mount_start)>1,"WASD still moves the mount in the M10 scene")
	tap(KEY_F);await frames(5)
	check(not world.is_riding(),"F safely dismounts after travel beside the village")
	await place(world.camps()[0])
	check(world.begin_stage(0),"real campaign encounter starts with random loot layer")
	await frames(8)
	var enemy: FrontierEnemy=world.enemies[0]
	var rolls: int=world.fstate.loot_rolls
	world.player.attack(enemy)
	for _i in range(1700):
		await frames(1)
		if enemy.dead: break
	check(enemy.dead and enemy.damage_from_companion>0,"explorer and companion kill a real encounter together")
	check(world.fstate.loot_rolls==rolls+1 and world.fstate.loot_history.size()==1,"real death callback grants exactly one random loot roll")
	var coins: int=world.fstate.coins
	world.encounter_defeated(enemy);world.encounter_defeated(enemy)
	check(world.fstate.loot_rolls==rolls+1 and world.fstate.coins==coins,"duplicate death callbacks cannot duplicate random or base rewards")
	tap(KEY_L);await frames(3)
	check(world.hud.loot_active and world.hud.modal.visible,"physical L key opens odds and loot history")
	world.hud.modal.hide()
	# Replay the cleared route's last available encounter through the ordinary world path.
	await place(world.camps()[0])
	check(world.begin_stage(0),"next campaign encounter is still available")
	await frames(6)
	enemy=world.enemies[0];enemy.take_damage(9999,true)
	check(world.fstate.loot_rolls==rolls+2,"second enemy earns a distinct roll")
	var previous_frontier: int=world.fstate.frontier
	var previous_rolls: int=world.fstate.loot_rolls
	world._spawn_stage(1,world.zone_serial);await frames(6)
	world.enemies[0].take_damage(9999,true)
	check(world.fstate.loot_rolls==previous_rolls+1 and world.fstate.frontier==previous_frontier,"replaying a cleared enemy grants a new roll without duplicating progression")
	await world._switch_zone(0,true,false);await frames(6)
	check(world.enemies.size()==3,"dungeon retains three enemies")
	enemy=world.enemies[0];var dungeon_rolls: int=world.fstate.loot_rolls
	enemy.take_damage(9999,true)
	check(world.fstate.loot_rolls==dungeon_rolls+1,"dungeon sentry death awards loot independently of reliquary")
	await world._switch_zone(0,false,false);await frames(6)
	check(HomesteadSave.valid(world.snapshot()),"live village and loot checkpoint validates")
	# Real M9 file import; keep its original bytes and reject failed writes atomically.
	clean(OLD_PATH);clean(IMPORT_PATH)
	var old:=envelope(RidingState.new(),9)
	check(RidingSave.new().write_save(old,OLD_PATH),"write isolated source checkpoint for migration test")
	var original_bytes:=FileAccess.get_file_as_bytes(OLD_PATH)
	before=world.fstate.snapshot()
	check(not world._import_m9_checkpoint(OLD_PATH,"user://m10_missing_directory/no.json") and before==world.fstate.snapshot(),"failed import write leaves running expedition unchanged")
	check(world._import_m9_checkpoint(OLD_PATH,IMPORT_PATH),"M9 file imports through durable destination-first path")
	await wait_zone();await frames(5)
	check(original_bytes==FileAccess.get_file_as_bytes(OLD_PATH),"M9 source bytes are unchanged after real import")
	check(world.fstate.buildings.is_empty() and world.fstate.village_stock==HomesteadCatalog.STARTER_STOCK,"import starts village exactly once without carrying old M10 buildings")
	# Controlled populated checkpoint for the independent process reload test.
	var s: HomesteadState=world.fstate
	s.bank={"Mosswood":800,"Mosswood Fibre":400,"Flint":400};s.coins=500
	s.build(0,"home");s.build(1,"lumber");s.recruit("Rowan");s.assign_job("Rowan","logging")
	s.villagers.Rowan.progress=12.5;s.loot_materials={"Mosswood":7};s.loot_coins=13
	s.saddle_action("attach","ember");s.set_favourite("scout_sword")
	var data: Dictionary=world.snapshot()
	check(HomesteadSave.valid(data),"populated checkpoint includes saddles, favourites and fractional worker progress")
	clean(TEST_PATH);var store:=HomesteadSave.new()
	check(store.write_save(data,TEST_PATH),"M10 atomic checkpoint write")
	check(store.write_save(data,TEST_PATH),"M10 keeps a previous valid backup")
	var bad_file:=FileAccess.open(TEST_PATH,FileAccess.WRITE);bad_file.store_string("broken");bad_file.close()
	var loaded:=store.load_save(TEST_PATH)
	check(store.recovered_backup and HomesteadSave.valid(loaded),"corrupt primary recovers a valid village backup")
	var invalid:=data.duplicate(true);invalid.state.loot_seed=-1
	check(not store.write_save(invalid,TEST_PATH) and store.load_save(TEST_PATH).state.buildings==data.state.buildings,"invalid checkpoint cannot replace recoverable progress")
	check(store.write_save(data,TEST_PATH),"checkpoint restored for independent process test")
	check(world.apply_snapshot(data),"world accepts validated M10 checkpoint")
	await wait_zone();await frames(5)
	check(world.fstate.villagers.has("Rowan") and world.fstate.buildings.size()==2 and not world.is_riding(),"load restores village and returns explorer safely on foot")
	print("[Primalbound World] HOMESTEAD %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
