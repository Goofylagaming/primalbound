class_name RangedPlayer
extends RidingPlayer
func is_ranged()->bool:return state is RangedState and (state as RangedState).combat_class()=="ranged"
func clear_shot(target:Node3D)->bool:
 var query:=PhysicsRayQueryParameters3D.create(global_position+Vector3(0,1.0,0),target.global_position+Vector3(0,1.0,0),1)
 return get_world_3d().direct_space_state.intersect_ray(query).is_empty()
func can_start_attack(target:Node3D)->bool:
 if not is_ranged():return super.can_start_attack(target)
 if (state as RangedState).ammo_count()<=0:
  emit_status("Out of ammunition. Visit the Outfitter for matching tier supplies.");cancel_action();return false
 if not clear_shot(target):
  emit_status("Shot blocked by cover. Move for a clear line of sight.");cancel_action();return false
 return true
func resolve_combat_hit(target:Node3D)->void:
 if not is_ranged():super.resolve_combat_hit(target);return
 if mounted or not clear_shot(target) or not (state as RangedState).consume_ammo():return
 var data:Dictionary=(state as RangedState).main_item()
 var shot:=RangedProjectile.new()
 if adventure.has_method("_acquire_ranged_projectile"):shot=adventure.call("_acquire_ranged_projectile") as RangedProjectile
 shot.target=target;shot.shooter=self;shot.flight_world=adventure;shot.source_state=state as RangedState;shot.damage=state.attack_damage();shot.speed=float(data.projectile_speed);shot.remaining=float(data.reach)+1.0
 shot.refresh_appearance();shot.visible=true;shot.set_physics_process(true)
 adventure.zone_root.add_child(shot);shot.global_position=global_position+Vector3(0,1.0,0);shot.direction=(target.global_position+Vector3(0,1.0,0)-shot.global_position).normalized()
 if absf(shot.direction.dot(Vector3.UP))<0.99:shot.look_at(shot.global_position+shot.direction)
 target.engaged=true
 if is_instance_valid(adventure) and is_instance_valid(adventure.audio):adventure.audio.play("ranged_ability")
