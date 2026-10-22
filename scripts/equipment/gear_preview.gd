class_name GearPreview
extends SubViewportContainer
var actor: GearVisual
var viewport_3d: SubViewport
var dragging := false
var yaw := 0.3
func _ready() -> void:
	custom_minimum_size=Vector2(300,345)
	stretch=true
	viewport_3d=SubViewport.new()
	viewport_3d.size=Vector2i(300,345)
	viewport_3d.own_world_3d=true
	viewport_3d.render_target_update_mode=SubViewport.UPDATE_WHEN_VISIBLE
	add_child(viewport_3d)
	var environment:=WorldEnvironment.new()
	environment.environment=Environment.new()
	environment.environment.background_mode=Environment.BG_COLOR
	environment.environment.background_color=Color("152a24")
	environment.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color=Color("d8e5dd")
	environment.environment.ambient_light_energy=0.65
	viewport_3d.add_child(environment)
	var light:=DirectionalLight3D.new();light.rotation_degrees=Vector3(-35,-40,0);light.light_energy=1.0
	viewport_3d.add_child(light)
	var camera:=Camera3D.new();camera.position=Vector3(0.6,1.3,-3.5)
	viewport_3d.add_child(camera);camera.look_at(Vector3(0,1.04,0));camera.fov=42
	actor=GearVisual.new();viewport_3d.add_child(actor);actor.configure("human");actor.rotation.y=yaw

func show_loadout(value: Dictionary) -> void:
	actor.apply_loadout(value)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		dragging=event.pressed;accept_event()
	elif event is InputEventMouseMotion and dragging:
		yaw-=event.relative.x*0.014;actor.rotation.y=yaw;accept_event()
