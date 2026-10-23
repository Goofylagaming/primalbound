class_name WorkshopCompanion
extends RidingCompanion
## M18+ QoL: the active companion can be dismissed and summoned on demand.

var summoned:=false

func _ready()->void:
 super._ready()
 follow_offset=Vector3(3.2,0,4.6)
 teleport_offset=Vector3(2.0,0.2,2.2)
 set_summoned(false,false)

func configure_profile(profile:Dictionary)->void:
 super.configure_profile(profile)
 set_summoned(summoned,false)

func set_summoned(value:bool,reposition:bool=true)->bool:
 if ridden and not value:return false
 summoned=value
 visible=value
 collision_layer=4 if value else 0
 collision_mask=1 if value else 0
 pending_hit=null
 velocity=Vector3.ZERO
 following=false
 if is_instance_valid(interaction_label):interaction_label.visible=false
 if value and reposition and is_instance_valid(player):
  var desired:=player.global_position+player.global_transform.basis*teleport_offset
  global_position=WorldNavigation.nearest(self,desired)+Vector3(0,0.1,0)
  _target_refresh=0.0
 return true

func _physics_process(delta:float)->void:
 if not summoned and not ridden:
  pending_hit=null
  velocity=Vector3.ZERO
  if is_instance_valid(_visual_root):_visual_root.locomotion(0)
  if is_instance_valid(interaction_label):interaction_label.visible=false
  return
 super._physics_process(delta)
