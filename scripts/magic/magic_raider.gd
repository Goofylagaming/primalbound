class_name MagicRaider
extends FrontierRaidEnemy

var cast_clock:=3.5
var aim_clock:=0.0
var locked_aim:=Vector3.ZERO

func _ready()->void:
 super._ready()
 display_name="Aether Raider"
 var focus:=MeshInstance3D.new();var shape:=SphereMesh.new();shape.radius=0.18;shape.height=0.36;focus.mesh=shape;focus.position=Vector3(0,1.25,-0.35)
 var mat:=PrimalPalette.material(Color("aa83de"));focus.material_override=mat;add_child(focus)

func _physics_process(delta:float)->void:
 super._physics_process(delta)
 if dead or not is_instance_valid(adventure) or adventure.transitioning:return
 var target:Node3D=adventure.player
 if aim_clock>0:
  aim_clock-=delta;label.text+="\nCHANNELING!"
  if aim_clock<=0:
   var shot:=MagicProjectile.new();shot.hostile=true;shot.shooter=self;shot.target=target;shot.magic_world=adventure;shot.spell_id="s01_0";shot.damage=hit_damage*1.15;shot.speed=15;shot.remaining=15
   adventure.zone_root.add_child(shot);shot.global_position=global_position+Vector3(0,1,0);shot.direction=(locked_aim-shot.global_position).normalized()
  return
 cast_clock-=delta
 var distance:=global_position.distance_to(target.global_position)
 if cast_clock<=0 and distance>4 and distance<14:
  var query:=PhysicsRayQueryParameters3D.create(global_position+Vector3(0,1,0),target.global_position+Vector3(0,1,0),1)
  if get_world_3d().direct_space_state.intersect_ray(query).is_empty():
   locked_aim=target.global_position+Vector3(0,1,0);aim_clock=1.0;cast_clock=4.5
