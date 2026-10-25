class_name RangedRaider
extends FrontierRaidEnemy
var shot_clock:=3.0
var aim_clock:=0.0
var locked_aim:=Vector3.ZERO
func _ready()->void:
 super._ready();display_name="Cragspanner Raider"
 var bow:=MeshInstance3D.new();var shape:=BoxMesh.new();shape.size=Vector3(0.9,0.12,0.15);bow.mesh=shape;bow.position=Vector3(0,1.2,-0.4);bow.material_override=PrimalPalette.material(Color("d79862"));add_child(bow)
func _physics_process(delta:float)->void:
 super._physics_process(delta)
 if dead or not is_instance_valid(adventure) or adventure.transitioning:return
 var target:Node3D=adventure.player
 if aim_clock>0:
  aim_clock-=delta;label.text+="\nAIMING - MOVE!"
  if aim_clock<=0:
   var shot:=RangedProjectile.new()
   if adventure.has_method("_acquire_ranged_projectile"):shot=adventure.call("_acquire_ranged_projectile") as RangedProjectile
   shot.hostile=true;shot.shooter=self;shot.target=target;shot.flight_world=adventure;shot.damage=hit_damage;shot.speed=18;shot.remaining=15
   shot.refresh_appearance();shot.visible=true;shot.set_physics_process(true)
   adventure.zone_root.add_child(shot);shot.global_position=global_position+Vector3(0,1,0);shot.direction=(locked_aim-shot.global_position).normalized()
   if absf(shot.direction.dot(Vector3.UP))<0.99:shot.look_at(shot.global_position+shot.direction)
  return
 shot_clock-=delta
 var distance:=global_position.distance_to(target.global_position)
 if shot_clock<=0 and distance>4 and distance<13:
  var query:=PhysicsRayQueryParameters3D.create(global_position+Vector3(0,1,0),target.global_position+Vector3(0,1,0),1)
  if get_world_3d().direct_space_state.intersect_ray(query).is_empty():
   locked_aim=target.global_position+Vector3(0,1,0);aim_clock=0.8;shot_clock=4.0
