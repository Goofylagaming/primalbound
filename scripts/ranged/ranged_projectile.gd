class_name RangedProjectile
extends Node3D
var target:Node3D
var shooter:Node3D
var damage:float=0
var speed:float=34
var remaining:float=20
var hostile:bool=false
var direction:=Vector3.FORWARD
var flight_world:Node
var source_state:RangedState
func _ready()->void:
 add_to_group("ranged_projectiles")
 refresh_appearance()
func refresh_appearance()->void:
 var mesh:=get_node_or_null("ProjectileMesh") as MeshInstance3D
 if not is_instance_valid(mesh):
  mesh=MeshInstance3D.new();mesh.name="ProjectileMesh";var shape:=BoxMesh.new();shape.size=Vector3(0.05,0.05,0.65);mesh.mesh=shape;add_child(mesh)
 var mat:=mesh.material_override as StandardMaterial3D
 if not is_instance_valid(mat):mat=StandardMaterial3D.new()
 mat.albedo_color=Color("ffad68") if hostile else Color("c5e3b3");mat.emission_enabled=true;mat.emission=mat.albedo_color*0.35;mesh.material_override=mat
 if not mesh.is_in_group("optional_fx"):mesh.add_to_group("optional_fx")
func reset_for_pool()->void:
 target=null;shooter=null;damage=0;remaining=0;hostile=false;direction=Vector3.FORWARD;flight_world=null;source_state=null
func _retire()->void:
 if has_meta("m35_pool_kind") and is_instance_valid(M35Pools):M35Pools.release_projectile(self)
 else:queue_free()
func _physics_process(delta:float)->void:
 if not is_instance_valid(flight_world) or flight_world.transitioning or not is_instance_valid(target) or not is_instance_valid(shooter):_retire();return
 if (not hostile and target.dead) or (hostile and target.health<=0):_retire();return
 var step:=minf(remaining,speed*delta);var next:=global_position+direction*step
 # Swept ray avoids tunnelling through terrain or cover, even at low frame rates.
 var query:=PhysicsRayQueryParameters3D.create(global_position,next,1)
 if not get_world_3d().direct_space_state.intersect_ray(query).is_empty():_retire();return
 var aim:=target.global_position+Vector3(0,1.0,0)
 var closest:=Geometry3D.get_closest_point_to_segment(aim,global_position,next)
 if closest.distance_to(aim)<0.7:
  if hostile:target.take_damage(damage,shooter)
  else:
   target.take_damage(damage,false)
   if source_state!=null:source_state.award_ranged_hit()
   var feedback:=flight_world.get("audio") as FeedbackAudio
   if is_instance_valid(feedback):feedback.play("ranged_hit")
  _retire();return
 global_position=next;remaining-=step
 if remaining<=0:_retire()
