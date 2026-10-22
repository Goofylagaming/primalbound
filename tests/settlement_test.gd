extends Node
var checks := 0
var failures: Array[String] = []
var world: Node
const TEST_PATH := "user://m11_roundtrip_test.json"
func _ready() -> void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var watchdog:=Timer.new();watchdog.wait_time=100;watchdog.one_shot=true;watchdog.process_mode=Node.PROCESS_MODE_ALWAYS
	watchdog.timeout.connect(func(): push_error("FAIL: M11 watchdog expired");get_tree().quit(1))
	add_child(watchdog);watchdog.start();call_deferred("run")
func check(ok: bool, message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else: failures.append(message);push_error("FAIL: "+message)
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func tap(code: int) -> void:
	for down in [true,false]:
		var event:=InputEventKey.new();event.keycode=code;event.physical_keycode=code;event.pressed=down
		get_tree().root.push_input(event,true)
func click_at(point: Vector2) -> void:
	for down in [true,false]:
		var event:=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.pressed=down;event.position=point;event.global_position=point;event.button_mask=MOUSE_BUTTON_MASK_LEFT if down else 0
		get_tree().root.push_input(event,true)
func click(control: Control) -> void:
	if not is_instance_valid(control): check(false,"click target exists");return
	click_at(control.get_global_rect().get_center())
func clean(path: String) -> void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
func envelope(s: HomesteadState, version: int=11) -> Dictionary:
	return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-48.0,0.2,63.0],"state":s.snapshot()}
func funded() -> SettlementState:
	var s:=SettlementState.new();s.coins=10000;s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500}
	return s
func wait_zone() -> void:
	for _i in range(500):
		await frames(1)
		if not world.transitioning and not world.village_refresh_queued: return
	check(false,"zone transition completed within budget")
func unit_tests() -> void:
	var s:=SettlementState.new()
	check(SettlementSave.valid(envelope(s)),"new M11 checkpoint validates")
	check(s.beds()==0 and s.stock_capacity()==400,"starter capacity preserved")
	for plot in [-1,10,1.5,"1",true]:
		var original:=s.snapshot()
		check(not s.remove_plot(plot) and s.snapshot()==original,"invalid plot clearing is atomic: "+str(plot))
	check(s.remove_plot(3) and s.removed_plots==[3],"empty plot can be cleared")
	var before:=s.snapshot()
	check(not s.remove_plot(3) and s.snapshot()==before,"clearing twice does not duplicate refunds")
	check(not s.build(3,"home") and s.snapshot()==before,"cleared plot refuses construction until restored")
	check(s.restore_plot(3) and s.removed_plots.is_empty(),"cleared plot restores free")
	check(s.build(0,"home") and int(s.building_at(0).level)==1,"new building starts at level one")
	before=s.snapshot()
	check(not s.upgrade_building(0) and s.snapshot()==before,"unaffordable upgrade spends nothing")
	check(not s.upgrade_building(9) and s.snapshot()==before,"empty plot cannot be upgraded")
	s=funded()
	var kinds: Array=["home","cottage","cottage","lumber","garden","quarry","store"]
	for i in range(kinds.size()):
		check(s.build(i,kinds[i]),"build "+str(kinds[i]))
		for level in [2,3]: check(s.upgrade_building(i) and int(s.building_at(i).level)==level,"upgrade %s to %d" % [kinds[i],level])
		before=s.snapshot()
		check(not s.upgrade_building(i) and s.snapshot()==before,"level three cap spends nothing: "+str(kinds[i]))
	check(s.beds()==18 and s.stock_capacity()==2200,"upgrades yield eighteen beds and expanded stock")
	for job in ["logging","foraging","quarrying"]: check(s.job_capacity(job)==6,"level-three workplace supports six "+job)
	for i in range(18):
		var id: String=SettlementCatalog.PEOPLE[i]
		check(s.recruit(id),"recruit "+id)
		check(s.assign_job(id,["logging","foraging","quarrying"][i/6]),"assign expanded worker "+id)
	check(s.villagers.size()==18,"eighteen residents recruited without replacing original six")
	check(SettlementSave.valid(envelope(s)),"fully upgraded eighteen-worker checkpoint validates")
	var wood:=int(s.village_stock.get("Mosswood",0));var fibre:=int(s.village_stock.get("Mosswood Fibre",0));var flint:=int(s.village_stock.get("Flint",0))
	s.tick_village(30)
	check(int(s.village_stock.Mosswood)==wood+12 and int(s.village_stock["Mosswood Fibre"])==fibre+18 and int(s.village_stock.Flint)==flint+12,"all eighteen residents produce once per full cycle")
	before=s.snapshot()
	check(not s.remove_plot(1) and before==s.snapshot(),"occupied upgraded housing is protected from plot destruction")
	check(not s.remove_plot(3) and before==s.snapshot(),"occupied upgraded workplace is protected")
	check(not s.remove_plot(0) and before==s.snapshot(),"dependent Hearth House is protected")
	for i in range(6): s.assign_job(SettlementCatalog.PEOPLE[i],"idle")
	var refund:=s.demolition_refund(3)
	check(refund=={"Mosswood":24,"Mosswood Fibre":12,"Flint":18},"refund includes upgrade spending")
	wood=int(s.village_stock.Mosswood)
	check(s.remove_plot(3) and s.building_at(3).is_empty() and s.removed_plots.has(3),"clearing removes building and marker state")
	check(int(s.village_stock.Mosswood)==wood+24,"refund credited once")
	before=s.snapshot()
	check(not s.remove_plot(3) and before==s.snapshot(),"repeat clear cannot farm refunds")
	s.village_stock={"Mosswood":1800};before=s.snapshot()
	check(not s.demolish(6) and before==s.snapshot(),"storehouse demolition cannot discard overflowing stock")
	s.village_stock={}
	check(s.demolish(6) and s.stock_capacity()==400,"empty upgraded storehouse can be demolished")
	check(SettlementSave.valid(envelope(s)),"demolition state validates")
	storage_tests()
	s=funded();s.build(0,"home");s.upgrade_building(0);s.build(1,"lumber");s.upgrade_building(1);s.recruit("Aven");s.assign_job("Aven","logging");s.tick_village(7.5);s.remove_plot(9)
	var data:=envelope(s)
	for field in ["removed_plots","buildings","villagers","village_stock"]:
		var invalid:=data.duplicate(true);invalid.state[field]="invalid"
		check(not SettlementSave.valid(invalid),"save rejects malformed "+field)
	for value in [0,4,1.5,"3",true]:
		var invalid:=data.duplicate(true);invalid.state.buildings[0].level=value
		check(not SettlementSave.valid(invalid),"save rejects invalid level "+str(value))
	var bad:=data.duplicate(true);bad.state.removed_plots=[0]
	check(not SettlementSave.valid(bad),"save rejects building on removed plot")
	bad=data.duplicate(true);bad.state.removed_plots=[9,9]
	check(not SettlementSave.valid(bad),"save rejects duplicated removed plot")
	bad=data.duplicate(true);bad.state.villagers["Ghost"]={"job":"idle","progress":0.0}
	check(not SettlementSave.valid(bad),"save rejects unknown resident")
	bad=data.duplicate(true);bad.state.village_stock={"Mosswood":401}
	check(not SettlementSave.valid(bad),"save rejects stock beyond capacity")
	bad=data.duplicate(true);bad.state.villagers.Aven.progress=30.0
	check(not SettlementSave.valid(bad),"save rejects invalid work progress")
	bad=data.duplicate(true);bad.state.loot_seed=-1
	check(not SettlementSave.valid(bad),"legacy loot validation retained")
	bad=data.duplicate(true);bad.state.gear={}
	check(not SettlementSave.valid(bad),"legacy equipped ownership validation retained")
	var old:=HomesteadState.new();old.coins=400;old.build(0,"home");old.build(1,"lumber");old.recruit("Rowan");old.assign_job("Rowan","logging");old.tick_village(9)
	var legacy:=envelope(old,10)
	var migration:=SettlementSave.migrate_m10(legacy)
	check(SettlementSave.valid(migration),"M10 settlement migrates to M11")
	check(migration.state.coins==legacy.state.coins and migration.state.village_stock==legacy.state.village_stock and migration.state.villagers==legacy.state.villagers,"import preserves stock jobs and partial work")
	check(not legacy.state.buildings[0].has("level") and migration.state.buildings[0].level==1,"import never mutates M10 source")
	check(migration.state.removed_plots==[] and migration.state.loot_seed==legacy.state.loot_seed,"migration retains loot seed and plots")
	clean(TEST_PATH)
	var store:=SettlementSave.new()
	check(store.write_save(data,TEST_PATH),"atomic M11 save writes")
	var loaded:=store.load_save(TEST_PATH)
	check(loaded==data,"JSON roundtrip preserves complete state")
	check(store.write_save(data,TEST_PATH),"second checkpoint backs up valid save")
	var broken:=FileAccess.open(TEST_PATH,FileAccess.WRITE);broken.store_string("{broken");broken.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and loaded==data,"corrupt primary recovers exact upgraded village")
	check(not store.write_save(bad,TEST_PATH) and store.load_save(TEST_PATH)==data,"invalid write cannot destroy recoverable checkpoint")
	check(store.write_save(data,TEST_PATH),"checkpoint restored for new-process reload")

func storage_tests() -> void:
	for destination in ["bank","village"]:
		var s:=SettlementState.new();s.inventory={"Mosswood":20,"Flint":10,"River Reed":3};s.bank={};s.village_stock={}
		check(s.transfer_materials(destination,"Mosswood",7,true),destination+" Store X transfers exact quantity")
		var bag: Dictionary=s.bank if destination=="bank" else s.village_stock
		check(s.count("Mosswood")==13 and bag.Mosswood==7,destination+" conserves counts")
		check(s.transfer_materials(destination,"Mosswood",3,false) and s.count("Mosswood")==16,destination+" Withdraw X moves exactly three")
		for amount in [-1,0,1.5,"3",true,1000001]:
			var original:=s.snapshot();check(not s.transfer_materials(destination,"Mosswood",amount,true) and original==s.snapshot(),destination+" rejects invalid quantity "+str(amount))
		var before:=s.snapshot()
		check(not s.transfer_materials(destination,"Mosswood",999,true) and before==s.snapshot(),destination+" exact transfer never truncates")
		check(s.transfer_materials(destination,"Mosswood","all",true) and s.count("Mosswood")==0,destination+" row Store All works")
		check(s.transfer_materials(destination,"","all",true,true),destination+" Store All Materials works")
		check(s.count("River Reed")== (3 if destination=="village" else 0),destination+" bulk respects allowed types")
		check(s.transfer_materials(destination,"","all",false,true),destination+" Withdraw All Materials works")
		check(s.count("Mosswood")==20 and s.count("Flint")==10 and s.count("River Reed")==3,destination+" bulk roundtrip loses no items")
		s.inventory={"Mosswood":155};bag.clear();bag["Flint"]=10
		check(s.transfer_materials(destination,"Flint","all",false) and s.count("Flint")==5 and bag.Flint==5,destination+" All respects free pack capacity")
		before=s.snapshot()
		check(not s.transfer_materials(destination,"Flint",1,false) and before==s.snapshot(),destination+" full pack refuses exact withdrawal")
		s.inventory={"Flint":10};bag.clear();bag["Mosswood"]=s.storage_capacity(destination)-3
		check(s.transfer_materials(destination,"Flint","all",true) and s.count("Flint")==7 and bag.Flint==3,destination+" Store All leaves overflow in pack")
		check(SettlementSave.valid(envelope(s)),destination+" transfer result is saveable")
		before=s.snapshot()
		check(not s.transfer_materials(destination,"unknown","all",true) and before==s.snapshot(),destination+" rejects unknown item atomically")

func run() -> void:
	print("[Primalbound World] M11 settlement / compact interface regression")
	unit_tests()
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/settlement.tscn").instantiate();add_child(world)
	for _i in range(500):
		await frames(1)
		if world.ready_for_play: break
	if not world.ready_for_play: check(false,"M11 boots");get_tree().quit(1);return
	check(world.testing and world.fstate is SettlementState,"M11 tests isolate personal progress")
	check(not world.hud.journal_panel.visible and not world.hud.command_panel.visible and not world.hud.mount_prompt.visible,"journal and companion strip hidden on startup")
	check(is_equal_approx(world.camera_controller.get_zoom(),26.0),"default camera starts farther out")
	tap(KEY_J);await frames(3);check(world.hud.journal_panel.visible,"J expands journal")
	tap(KEY_J);await frames(3);check(not world.hud.journal_panel.visible,"J collapses journal")
	tap(KEY_I);await frames(3);check(world.hud.journal_panel.visible and world.hud.tabs.current_tab==1,"I opens pack tab")
	tap(KEY_ESCAPE);await frames(3);check(not world.hud.journal_panel.visible and not get_tree().paused,"Esc closes journal without pause")
	world.player.cancel_action();world.player.global_position=WorldNavigation.nearest(world.player,Vector3(0,0,20))+Vector3(0,.1,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,0)
	world.camera_controller.setup(world.player);await frames(15)
	var target: Vector2=world.camera_controller.get_camera().unproject_position(world.companion.global_position+Vector3(0,1.1,0))
	click_at(target);await frames(3);world.hud.refresh()
	check(world.companion_selected and world.hud.command_panel.visible,"physical companion click reveals controls")
	check(world.hud.command_panel.size.x<=600,"companion bar substantially narrower")
	click(world.hud.companion_close);await frames(3);check(not world.hud.command_panel.visible,"close hides companion bar")
	world.companion_selected=true;world.hud.refresh();click_at(Vector2(700,390));await frames(3)
	check(not world.companion_selected,"click elsewhere deselects companion")
	world.player.cancel_action();world.player.global_position=WorldNavigation.nearest(world.player,Vector3(0,0,20))+Vector3(0,.1,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,0);world.camera_controller.setup(world.player);await frames(8)
	tap(KEY_E);await frames(4)
	check(world.hud.gear_panel.visible and world.hud.gear_panel.scale==Vector2(.86,.86),"equipment opens at compact scale")
	var spear_index: int=world.hud.displayed_ids.find("scout_spear")
	world.hud.item_list.select(spear_index);world.hud._item_selected();await frames(3)
	click(world.hud.equip_button);await frames(4)
	check(world.fstate.loadout.main=="scout_spear","mouse Equip works through scaled equipment window")
	tap(KEY_E);await frames(3)
	tap(KEY_TAB);await frames(4)
	check(world.hud.atlas_panel.visible and world.hud.atlas_panel.scale==Vector2(.86,.86),"atlas opens at compact scale")
	tap(KEY_TAB);await frames(3)
	tap(KEY_F);await frames(3)
	check(world.companion_menu_open and not world.hud.command_panel.visible,"F still opens companion interaction without selected bar")
	world.request_mount_action("attach");await frames(3)
	world.request_mount_action("ride");await frames(4)
	check(world.is_riding() and not world.hud.command_panel.visible,"mount works with compact interface")
	var riding_pos: Vector3=world.player.global_position
	var key:=InputEventKey.new();key.keycode=KEY_W;key.physical_keycode=KEY_W;key.pressed=true;get_tree().root.push_input(key,true)
	await frames(30);key=InputEventKey.new();key.keycode=KEY_W;key.physical_keycode=KEY_W;key.pressed=false;get_tree().root.push_input(key,true);await frames(4)
	check(world.player.global_position.distance_to(riding_pos)>1,"WASD still moves mount in M11 scene")
	check(world.hud.mount_prompt.visible,"small dismount prompt remains while riding")
	tap(KEY_F);await frames(5)
	check(not world.is_riding(),"F safely dismounts in M11")
	world.player.cancel_action();world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.companion.global_position=world.player.global_position+Vector3(2,0,1);world.camera_controller.setup(world.player)
	var s:=world.fstate as SettlementState
	s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500}
	check(world.village_action("build","home",0),"physical village context builds home")
	await wait_zone();await frames(4)
	world.hud.selected_plot=0;world.hud.open_village();await frames(4)
	click(world.hud.upgrade_button);await wait_zone();await frames(4)
	check(int(s.building_at(0).level)==2 and s.beds()==4,"mouse upgrade increases housing capacity")
	world.hud.selected_plot=9;world.hud.open_village();await frames(4)
	click(world.hud.clear_plot_button);await frames(3)
	check(world.hud.demolition.visible and not s.removed_plots.has(9),"plot destruction requires confirmation")
	world.hud.demolition.get_cancel_button().pressed.emit();await frames(3)
	check(not s.removed_plots.has(9),"cancel leaves plot intact")
	click(world.hud.clear_plot_button);await frames(3);world.hud.demolition.get_ok_button().pressed.emit();await wait_zone();await frames(4)
	check(s.removed_plots.has(9),"confirmed destruction persists after geometry refresh")
	var found:=false
	for label in world.zone_root.find_children("*","Label3D",true,false):
		if label.text=="PLOT 10": found=true
	check(not found,"cleared marker absent from world")
	world.hud.selected_plot=9;world.hud.open_village();await frames(3);click(world.hud.restore_plot_button);await wait_zone();await frames(4)
	check(not s.removed_plots.has(9),"restore plot button works")
	world.hud.village_page="stock";world.hud.open_village();await frames(3)
	s.inventory={"Mosswood":12};s.village_stock={};world.hud.refresh()
	world.hud.storage_amount.text="5";click(world.hud.storage_buttons["Mosswood"][2]);await frames(3)
	check(s.count("Mosswood")==7 and int(s.village_stock.get("Mosswood",0))==5,"mouse Store X uses custom quantity")
	world.hud.storage_amount.text="1.5";var before:=s.snapshot();click(world.hud.storage_buttons["Mosswood"][2]);await frames(3)
	check(before==s.snapshot(),"invalid custom text changes nothing")
	click(world.hud.store_all_button);await frames(3)
	check(s.count("Mosswood")==0 and s.village_stock.Mosswood==12,"mouse Store All moves pack materials")
	click(world.hud.withdraw_all_button);await frames(3)
	check(s.count("Mosswood")==12 and s.village_stock.is_empty(),"mouse Withdraw All moves village stock")
	click(world.hud.storage_amount);var pos: Vector3=world.player.global_position;tap(KEY_W);await frames(8)
	check(world.player.global_position.distance_to(pos)<0.15,"text focus suppresses movement")
	world.hud.modal.hide();await frames(2)
	var bank_point: FrontierPoint
	for point in world.points:
		if point.kind=="bank": bank_point=point;break
	world.player.global_position=bank_point.global_position+Vector3(0,.1,2);world.service_point=bank_point
	world.hud.open_storage();await frames(5)
	s.bank={};world.hud.storage_amount.text="3";click(world.hud.storage_buttons["Mosswood"][2]);await frames(3)
	check(s.count("Mosswood")==9 and s.bank.Mosswood==3,"custom controls work at town bank")
	world.player.global_position=Vector3(0,.1,0);before=s.snapshot()
	check(not world.storage_action("bank","Mosswood","all",true) and before==s.snapshot(),"remote bank transfers refused")
	world.hud.modal.hide();world.player.cancel_action()
	var legacy:=HomesteadState.new();legacy.build(0,"home")
	var source:="user://m11_import_source_test.json";var destination:="user://m11_import_destination_test.json"
	clean(source);clean(destination)
	check(HomesteadSave.new().write_save(envelope(legacy,10),source),"legacy checkpoint fixture writes")
	var original_bytes:=FileAccess.get_file_as_bytes(source);before=s.snapshot()
	check(not world._import_m10_checkpoint(source,"user://missing_m11_folder/destination.json") and before==s.snapshot(),"failed migration write leaves running state unchanged")
	check(world._import_m10_checkpoint(source,destination),"M10 import writes and applies M11 checkpoint")
	await wait_zone();await frames(3)
	check(FileAccess.get_file_as_bytes(source)==original_bytes and int(s.building_at(0).level)==1,"import preserves original bytes and village")
	check(SettlementSave.valid(world.snapshot()),"integrated scene snapshot validates")
	world.free()
	print("[Primalbound World] SETTLEMENT %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
