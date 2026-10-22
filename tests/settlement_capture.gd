extends Node
func _ready() -> void: call_deferred("run")
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func capture(title: String) -> void:
	await RenderingServer.frame_post_draw
	var path := OS.get_environment("PRIMALBOUND_CAPTURE_DIR")
	if path.is_empty(): path="user://"
	get_viewport().get_texture().get_image().save_png(path.path_join("PrimalboundWorld-M11-"+title+".png"))
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/settlement.tscn").instantiate();add_child(world)
	for _i in range(900):
		await frames(1)
		if world.ready_for_play: break
	if not world.ready_for_play: get_tree().quit(1);return
	var s:=world.fstate as SettlementState
	s.coins=10000;s.bank={"Mosswood":1000,"Flint":500,"Mosswood Fibre":500}
	var kinds: Array=["home","lumber","garden","quarry","cottage","store","cottage"]
	for i in range(kinds.size()):
		s.build(i,kinds[i]);s.upgrade_building(i);s.upgrade_building(i)
	for i in range(18):
		s.recruit(SettlementCatalog.PEOPLE[i]);s.assign_job(SettlementCatalog.PEOPLE[i],["logging","foraging","quarrying"][i/6])
	s.remove_plot(9)
	await world._switch_zone(0,false,false)
	world.player.global_position=WorldNavigation.nearest(world.player,Vector3(-48,0,76))+Vector3(0,.1,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,0)
	world.camera_controller.setup(world.player);world.camera_controller._yaw=deg_to_rad(-15);world.camera_controller._pitch=deg_to_rad(-58);world.camera_controller.set_zoom(38)
	world.hud.set_status("18 residents / upgraded homes and gathering sites / B village / J journal / click companion for controls")
	await frames(25);await capture("Village")
	world.companion_selected=true;world.hud.refresh();await frames(5);await capture("Companion")
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.camera_controller.setup(world.player)
	world.hud.selected_plot=1;world.hud.open_village();await frames(8);await capture("Plots")
	world.hud.village_page="people";world.hud.open_village();await frames(8);await capture("Residents")
	world.hud.village_page="stock";world.hud.open_village();await frames(8);await capture("Storage")
	world.hud.modal.hide();world.hud.toggle_gear();await frames(8);await capture("Armoury")
	world.hud.gear_panel.hide();world.hud.toggle_atlas();await frames(8);await capture("Atlas")
	world.free();print("[Primalbound World] SETTLEMENT CAPTURE PASS: actual M11 engine captures")
	get_tree().quit()
