extends Node
var checks:=0
var failures: Array[String]=[]
var world: Node
const TEST_PATH:="user://m7_roundtrip_test.json"
func _ready() -> void: call_deferred("run")
func check(ok: bool, message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else: failures.append(message);push_error("FAIL: "+message)
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func envelope(s: GearState) -> Dictionary:
	return {"version":7,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-49,0.3,45],"state":s.snapshot()}
func point(kind: String) -> FrontierPoint:
	for p in world.points:
		if p.kind==kind: return p
	return null
func place(p: Vector3) -> void:
	world.player.cancel_action();world.player.global_position=WorldNavigation.nearest(world.player,p)+Vector3(0,0.1,0);world.player.velocity=Vector3.ZERO
	world.companion.global_position=world.player.global_position+Vector3(2,0,1)
	world.companion.velocity=Vector3.ZERO
	world.hud.modal.hide();world.hud.atlas_panel.hide();world.hud.gear_panel.hide()
	await frames(10)
func key(code: int, pressed: bool=true) -> void:
	var event:=InputEventKey.new();event.keycode=code;event.physical_keycode=code;event.pressed=pressed
	get_tree().root.push_input(event,true)
func unit_tests() -> void:
	var ids:=GearCatalog.ids()
	check(ids.size()==24,"24 authored equipment definitions")
	var seen: Dictionary={}
	for id in ids:
		var item:=GearCatalog.item(id)
		check(not item.is_empty() and not seen.has(id) and GearCatalog.SLOTS.has(item.slot),"unique legal equipment: "+id)
		seen[id]=true
	check(GearCatalog.item("unknown").is_empty(),"unknown equipment rejected")
	var s:=GearState.new()
	check(s.gear_used()==8 and s.worn("scout_sword") and s.worn("scout_shield"),"new explorer starts visibly equipped with sword, shield, armour and spare spear")
	check(is_equal_approx(s.armour_reduction(),0.15),"scout armour slots total 15 percent")
	var old:=s.snapshot();s.equip("iron_sword")
	check(s.snapshot()==old,"unowned equipment cannot be equipped")
	s.equip("scout_spear")
	check(s.loadout.off=="" and s.owned("scout_shield")==1,"two-handed spear clears shield slot without losing ownership")
	old=s.snapshot();s.equip("scout_shield")
	check(s.snapshot()==old,"shield cannot be combined with two-handed spear")
	s.equip("scout_sword");s.equip("scout_shield")
	old=s.snapshot();s.dispose("scout_shield",true);s.dispose("scout_shield",false)
	check(s.snapshot()==old,"worn last copy protected from salvage and sale")
	s.obtain("scout_shield");s.dispose("scout_shield",true)
	check(s.owned("scout_shield")==1 and s.worn("scout_shield") and s.count("Flint")==2,"spare worn-type copy salvages without removing active item")
	old=s.snapshot();s.forge("iron_sword",true);s.forge("unknown");s.forge("bone_shield")
	check(s.snapshot()==old,"locked and unknown crafts or purchases are atomic")
	s.inventory={};old=s.snapshot();s.forge("scout_sword")
	check(s.snapshot()==old,"missing crafting materials spend nothing")
	s.inventory={"Mosswood":3,"Flint":3,"Mosswood Fibre":2};s.forge("scout_sword")
	check(s.owned("scout_sword")==2 and s.used()==0 and int(s.xp.Crafting)==10,"crafting consumes exact ingredients and creates an actual item")
	var coins:=s.coins;s.forge("scout_sword",true)
	check(s.coins==coins-int(GearCatalog.item("scout_sword").price) and s.owned("scout_sword")==3,"buy spends displayed price once")
	coins=s.coins;s.dispose("scout_sword",false)
	check(s.coins==coins+int(GearCatalog.item("scout_sword").sell) and s.owned("scout_sword")==2,"selling one spare gives exact coins")
	s.inventory={"Flint":160};old=s.snapshot();s.dispose("scout_sword",true)
	check(s.snapshot()==old,"full material pack refuses salvage with no lost item")
	s.inventory={};s.gear={"scout_sword":60};s.loadout={}
	for slot in GearCatalog.SLOTS: s.loadout[slot]=""
	s.loadout.main="scout_sword";s.coins=10000
	old=s.snapshot();s.forge("scout_sword",true)
	check(s.snapshot()==old,"full equipment bag refuses purchase with no lost coins")
	check(not s.obtain("bone_shield") and s.mail_used()==1,"full gear bag stores a reward for later")
	s.dispose("scout_sword",true);s.claim_mail()
	check(s.gear_used()==60 and s.owned("bone_shield")==1 and s.mail_used()==0,"salvaging frees a gear slot and claiming mail preserves reward")
	s=GearState.new()
	for i in range(1,11): s.complete_stage(i)
	check(s.owned(GearCatalog.reward(10))==2,"first guardian grants one gear reward")
	var before_gear:=s.gear.duplicate(true);s.complete_stage(10)
	check(s.gear==before_gear,"guardian replay cannot duplicate first-clear gear")
	s.clear_map_dungeon(1,0);before_gear=s.gear.duplicate(true);s.clear_map_dungeon(1,0)
	check(s.gear==before_gear,"dungeon replay cannot duplicate first-clear equipment")
	s=GearState.new();s.frontier=1001;s.armour_level=2;s.weapon_level=2
	check(is_equal_approx(s.attack_damage(),11*1.65),"earned-tier power applied once to equipment damage")
	check(is_equal_approx(s.incoming_damage(100),85),"legacy armour rank does not double-count new worn armour")
	for id in ids:
		s.obtain(id)
		if GearCatalog.item(id).slot=="off": s.unequip("main")
		s.equip(id)
		check(s.worn(id),"equipment can occupy its assigned slot: "+id)
	var data:=envelope(s)
	check(GearSave.valid(data),"complete equipped snapshot passes strict validation")
	for corrupt in ["unknown", "count", "slot", "unowned", "conflict", "overflow", "version", "mail"]:
		var bad:=data.duplicate(true)
		match corrupt:
			"unknown": bad.state.gear["ghost"]=1
			"count": bad.state.gear["scout_sword"]=1.5
			"slot": bad.state.loadout.head="scout_sword"
			"unowned": bad.state.gear.erase(bad.state.loadout.head)
			"conflict": bad.state.loadout.main="iron_spear";bad.state.loadout.off="iron_shield"
			"overflow": bad.state.gear["scout_sword"]=61
			"version": bad.version=6
			"mail": bad.state.gear_mail={"ghost":1}
		check(not GearSave.valid(bad),"malformed equipment save rejected: "+corrupt)
	var legacy:=ExpeditionState.new()
	legacy.weapon_level=2;legacy.armour_level=2;legacy.frontier=11
	var m6: Dictionary={"version":6,"tier":1,"region":0,"dungeon":false,"health":70,"position":[-49,0.3,45],"state":legacy.snapshot()}
	var original:=m6.duplicate(true);var migrated:=GearSave.migrate_m6(m6)
	check(m6==original,"M6 conversion never mutates its source")
	check(GearSave.valid(migrated) and migrated.state.loadout.main=="iron_spear" and migrated.state.loadout.chest=="iron_chest","paid M6 ranks convert into matching visible equipment")
	check(migrated.state.coins==m6.state.coins and migrated.state.frontier==11 and migrated.health==70,"M6 import preserves coins, campaign and health")
	check(GearSave.GEAR_PATH!=ExpeditionSave.EXPEDITION_PATH,"M7 has a separate save path")

func run() -> void:
	print("[Primalbound World] M7 equipment regression")
	unit_tests()
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/equipment.tscn").instantiate();add_child(world)
	for _i in range(600):
		await frames(1)
		if world.ready_for_play: break
	check(world.ready_for_play and world.testing,"M7 boots with real saves isolated")
	if not world.ready_for_play: get_tree().quit(1);return
	var audio_events:Array[String]=[]
	world.audio.cue_played.connect(func(kind:String):audio_events.append(kind))
	var s:=world.fstate as GearState
	var player:=world.player as GearPlayer
	var visual:=player._visual_root as GearVisual
	check(visual!=null and world.hud is GearHUD,"M7 uses equipment actor and equipment HUD")
	check(visual.rendered_slots.size()==7 and visual.mounts.size()==12,"all seven gear slots have real attached geometry")
	for attachment in visual.mounts:
		check(attachment.get_parent()==visual.skeleton and visual.skeleton.find_bone(attachment.bone_name)>=0,"equipment attaches to valid bone: "+attachment.bone_name)
	for action in ["sword","spear","guard"]:
		check(visual.animator.has_animation(visual.clips[action]),"authored animation exists for "+action)
	key(KEY_E);await frames(4)
	check(world.hud.gear_panel.visible,"E input opens equipment UI")
	check(world.hud.preview.actor.shown_loadout==s.loadout,"preview and world display identical equipped items")
	check(Rect2(Vector2.ZERO,Vector2(1280,720)).encloses(world.hud.gear_panel.get_global_rect()),"equipment panel fits 1280x720 viewport")
	var original_position:=player.global_position
	var destinations: Array[int]=[0]
	player.destination_changed.connect(func(_p): destinations[0]+=1)
	var press:=InputEventMouseButton.new();press.button_index=MOUSE_BUTTON_LEFT;press.pressed=true;press.position=Vector2(20,440)
	get_tree().root.push_input(press,true);await frames(10)
	check(destinations[0]==0 and not player.is_moving() and Vector2(player.global_position.x-original_position.x,player.global_position.z-original_position.z).length()<0.1,"world clicks cannot leak through open equipment panel")
	var panel_yaw: float=world.hud.preview.yaw
	world.hud.preview._gui_input(press)
	var drag:=InputEventMouseMotion.new();drag.relative=Vector2(30,0);world.hud.preview._gui_input(drag)
	check(world.hud.preview.yaw!=panel_yaw,"dragging preview rotates its independent character")
	world.hud.item_list.select(world.hud.displayed_ids.find("scout_spear"));world.hud._item_selected()
	var equip_pos: Vector2=world.hud.equip_button.get_global_rect().get_center()
	for down in [true,false]:
		var e:=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=down;e.position=equip_pos;e.global_position=equip_pos
		get_tree().root.push_input(e,true)
	await frames(3)
	check(s.loadout.main=="scout_spear" and not world.hud.preview.actor.rendered_slots.has("off"),"mouse Equip button updates world and preview, including two-handed shield removal")
	world.gear_action("equip","scout_sword");world.gear_action("equip","scout_shield")
	key(KEY_ESCAPE);await frames(2)
	check(not world.hud.gear_panel.visible and not get_tree().paused,"Escape closes equipment without pausing")
	var before:=s.snapshot();world.gear_action("buy","scout_sword")
	check(s.snapshot()==before,"remote outfitter purchase is rejected")
	await place(point("smith").global_position+Vector3(0,0,1.7));point("smith").interact(player)
	var coins:=s.coins;world.gear_action("buy","scout_sword")
	check(s.coins==coins-30 and s.owned("scout_sword")==2,"physical outfitter purchases a bag item")
	await place(point("merchant").global_position+Vector3(0,0,1.7));point("merchant").interact(player)
	coins=s.coins;world.gear_action("sell","scout_sword")
	check(s.coins==coins+7 and s.owned("scout_sword")==1,"physical merchant sells spare equipment without removing worn weapon")
	await place(Vector3(-46,0,47))
	world.gear_action("equip","scout_spear");await frames(3)
	check(not visual.rendered_slots.has("off") and s.owned("scout_shield")==1,"equipping spear immediately removes visible shield only")
	check(player.combat_reach()>3 and player.combat_interval()==1.0,"spear has longer reach and its own attack speed")
	world.gear_action("equip","scout_sword");world.gear_action("equip","scout_shield");await frames(3)
	check(visual.rendered_slots.has("off") and player.combat_interval()<0.8,"sword and shield restore together with faster attack timing")
	var head_mount: BoneAttachment3D=visual.rendered_slots.head[0]
	var mount_position:=head_mount.global_position
	player.set_destination(player.global_position+Vector3(3,0,0));await frames(20)
	check(head_mount.global_position.distance_to(mount_position)>0.5 and visual.current_state=="run","worn armour moves with animated explorer")
	player.cancel_action();await frames(5)
	for prefix in GearCatalog.PREFIX:
		for kind in GearCatalog.TYPES:
			if not s.gear.has(prefix+"_"+kind): s.obtain(prefix+"_"+kind)
		world.gear_action("equip",prefix+"_sword")
		for slot in GearCatalog.SLOTS:
			world.gear_action("equip",prefix+"_"+str({"main":"sword","off":"shield"}.get(slot,slot)))
		await frames(3)
		check(visual.mounts.size()==12 and visual.rendered_slots.size()==7,"full visible equipment set assembles: "+prefix)
		check(visual.skeleton.find_children("Equipment_*","BoneAttachment3D",true,false).size()==12,"swapping sets leaves no duplicate armour attachments: "+prefix)
		world.gear_action("equip",prefix+"_spear");await frames(2)
		check(visual.rendered_slots.size()==6 and not visual.rendered_slots.has("off"),"spear model replaces sword and shield for set: "+prefix)
	world.gear_action("equip","scout_sword")
	for slot in GearCatalog.SLOTS:
		world.gear_action("equip","scout_"+str({"main":"sword","off":"shield"}.get(slot,slot)))
	await frames(3)
	# Controlled enemy gives measurable directional, guard and attack-windup checks.
	world.companion.set_physics_process(false)
	var enemy:=FrontierEnemy.new();enemy.adventure=world;enemy.configured_hp=1000;enemy.position=player.global_position+Vector3(0,0,-2)
	world.zone_root.add_child(enemy);enemy.set_physics_process(false);world.enemies.append(enemy)
	player.rotation.y=0;player.combat_target=null
	player.guard=100;player.health=100
	check(player.set_guard(true),"shield can enter guard without selecting an enemy")
	check(audio_events.has("melee_ability"),"raising the shield plays the melee ability cue")
	player.take_damage(20,enemy)
	check(player.guarding and is_equal_approx(player.health,100-20*0.55*0.85),"frontal hit reduced by guard then armour, without forcing auto-attack")
	check(player.blocked_hits==1 and player.guard==86,"successful block spends guard once")
	player.health=100;enemy.global_position=player.global_position+Vector3(0,0,2)
	player.take_damage(20,enemy)
	check(is_equal_approx(player.health,83) and player.blocked_hits==1,"rear hit bypasses directional shield")
	player.health=100;enemy.global_position=player.global_position+Vector3(0,0,-2)
	player.take_area_damage(20,enemy)
	check(is_equal_approx(player.health,83) and player.blocked_hits==1,"guardian ground attack bypasses shield")
	var enemy_health:=enemy.health;await frames(60)
	check(enemy.health==enemy_health and player.pending_hit==null,"guarding cannot also attack")
	check(player.guard<86,"holding guard drains the meter")
	before=s.snapshot();world.gear_action("equip","scout_spear")
	check(s.snapshot()==before,"equipment swapping rejected during combat")
	player.guard=9;player.take_damage(20,enemy)
	check(not player.guarding and player.guard_broken>0,"insufficient guard breaks the shield stance")
	check(not player.set_guard(true),"broken guard cannot immediately reactivate")
	player.cancel_action();enemy.engaged=false
	await frames(180)
	check(player.guard>20 and player.guard_broken==0,"guard recovers after the break delay")
	player.guard=100;key(KEY_SPACE);await frames(3)
	check(player.guarding and visual.current_state=="guard","physical Space input plays shield-block animation")
	key(KEY_SPACE,false);await frames(1)
	check(not player.guarding,"Space release stops guard")
	player.set_guard(true);player.set_destination(player.global_position+Vector3(1,0,0))
	check(not player.guarding,"moving cancels guarding")
	player.cancel_action();enemy.engaged=false
	player.set_guard(true);world.hud.toggle_pause()
	check(get_tree().paused and not player.guarding,"pause releases guard to avoid stuck held input")
	world.hud.toggle_pause();await frames(2)
	player.attack_cooldown=0;enemy.global_position=player.global_position+Vector3(0,0,-2);enemy.health=1000
	var melee_hits_before:=audio_events.count("melee_hit")
	player.attack(enemy);await frames(8)
	check(visual.current_state=="sword" and enemy.health==1000,"sword swing winds up before its hit")
	await frames(16)
	check(enemy.health<1000 and is_equal_approx(1000-enemy.health,s.attack_damage()),"sword hit applies equipment damage exactly once")
	check(audio_events.count("melee_hit")==melee_hits_before+1,"confirmed sword damage plays the melee impact cue")
	player.cancel_action();enemy.engaged=false
	world.enemies.erase(enemy);enemy.free()
	world.companion.set_physics_process(true)
	# Genuine campaign fight, no injected damage, with new player/companion controllers.
	await place(world.camps()[0]);check(world.begin_stage(0),"equipped explorer can start a real campaign encounter")
	await frames(5);var actual: FrontierEnemy=world.enemies[0]
	player.health=100;player.attack(actual)
	for _i in range(1000):
		await frames(1)
		if actual.dead: break
	check(actual.dead and s.frontier==2,"real sword/shield combat advances the campaign")
	check(actual.damage_from_companion>0,"companion still contributes to equipment combat")
	# A late map can be surveyed while equipment, stats and preview remain synchronized.
	check(world.request_travel(10,19),"M7 accepts atlas travel to Tier 10")
	for _i in range(600):
		await frames(1)
		if not world.transitioning: break
	check(world.tier==10 and world.region==19 and visual.shown_loadout==s.loadout,"tier travel preserves every worn slot")
	world.hud.toggle_gear();await frames(3)
	check(world.hud.preview.actor.shown_loadout==s.loadout,"preview remains synchronized after tier travel")
	world.hud.gear_panel.hide()
	var data: Dictionary=world.snapshot()
	check(GearSave.valid(data),"live M7 world snapshot validates")
	var store:=GearSave.new()
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(TEST_PATH+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_PATH+suffix))
	check(store.write_save(data,TEST_PATH),"M7 atomic checkpoint writes")
	var loaded:=store.load_save(TEST_PATH)
	check(GearSave.valid(loaded) and loaded.state.loadout==data.state.loadout,"JSON roundtrip preserves exact equipped appearance")
	check(store.write_save(data,TEST_PATH),"M7 backup preserved on second write")
	var file:=FileAccess.open(TEST_PATH,FileAccess.WRITE);file.store_string("{broken");file.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and GearSave.valid(loaded),"corrupt primary recovers equipment from backup")
	var invalid:=data.duplicate(true);invalid.state.loadout.main="ghost"
	check(not store.write_save(invalid,TEST_PATH) and store.load_save(TEST_PATH).state.loadout==data.state.loadout,"invalid equipment write cannot replace recoverable save")
	check(store.write_save(data,TEST_PATH),"checkpoint retained for separate-process reload test")
	world.gear_action("equip","scout_spear");await frames(2)
	check(world.apply_snapshot(data),"M7 load accepts a validated checkpoint")
	for _i in range(600):
		await frames(1)
		if not world.transitioning: break
	await frames(5)
	check(s.loadout==data.state.loadout and visual.shown_loadout==data.state.loadout,"loading restores stats and visible gear together")
	world.free();await frames(3)
	print("[Primalbound World] GEAR %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
