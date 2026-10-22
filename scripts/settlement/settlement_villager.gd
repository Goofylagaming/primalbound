class_name SettlementVillager
extends Node3D
## Cosmetic residents use the actual nav mesh. Production lives in saved domain state.
var adventure: Node
var resident_id := "Rowan"
var visual: ActorVisual
var title: Label3D
var path := PackedVector3Array()
var target_index := 0
var clock := 0.0
var outward := true

func _ready() -> void:
	name="Resident"+resident_id
	visual=ActorVisual.new();add_child(visual);visual.configure("keeper")
	title=Label3D.new();title.position.y=2.5;title.font_size=22;title.pixel_size=0.012
	title.billboard=BaseMaterial3D.BILLBOARD_ENABLED;title.outline_size=4
	add_child(title)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(adventure) or adventure.transitioning or not adventure.ready_for_play: return
	var s:=adventure.fstate as HomesteadState
	if not s.villagers.has(resident_id): return
	var job: String=s.villagers[resident_id].job
	title.text=resident_id+" / "+str(HomesteadCatalog.JOBS[job].name)
	clock-=delta
	if clock<=0:
		clock=8.0;outward=not outward
		var i:=SettlementCatalog.PEOPLE.find(resident_id)
		var destination:=Vector3(-75+(i%9)*7+(2 if outward else 0),0,75+(i/9)*2)
		var map:=get_world_3d().navigation_map
		path=NavigationServer3D.map_get_path(map,NavigationServer3D.map_get_closest_point(map,global_position),NavigationServer3D.map_get_closest_point(map,destination),true)
		target_index=0
	if target_index<path.size():
		var target:=path[target_index]+Vector3(0,0.05,0)
		var offset:=target-global_position
		if offset.length()<0.15: target_index+=1
		else:
			global_position=global_position.move_toward(target,delta*1.7)
			rotation.y=lerp_angle(rotation.y,atan2(-offset.x,-offset.z),minf(1,delta*6))
			visual.locomotion(1.7)
			return
	visual.locomotion(0)
	if job!="idle" and visual.action_clock<=0: visual.action("gather",1.8)
