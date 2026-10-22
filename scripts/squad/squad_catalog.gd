class_name SquadCatalog
extends RefCounted
## Original companion commands. Skill data is kept separate from ordinary attacks.
const ORDER := ["ember", "cinder", "tide"]
const MODES := ["assist", "passive"]
const RALLY_DURATION := 6.0
const RALLY_MULTIPLIER := 1.35

static func skill(id: String) -> Dictionary:
	match id:
		"ember":
			return {"name":"Pack Rally", "cooldown":18.0, "windup":0.35,
				"description":"Explorer and companion deal +35% damage for 6 seconds. Requires a nearby combat target."}
		"cinder":
			return {"name":"Breaker Bite", "cooldown":16.0, "windup":0.55,
				"description":"A double-strength bite interrupts attacks and staggers the target. Guardians recover faster."}
		"tide":
			return {"name":"Hamstring", "cooldown":12.0, "windup":0.30,
				"description":"A 1.5x strike slows enemy movement by 50% for 4 seconds. Does not prevent ground attacks."}
	return {}

static func clear_sight(actor: Node3D, target: Node3D) -> bool:
	# Called only while processing a physics tick, never directly from UI/input.
	if not is_instance_valid(actor) or not is_instance_valid(target): return false
	var from := actor.global_position + Vector3(0,0.9,0)
	var to := target.global_position + Vector3(0,0.9,0)
	var query := PhysicsRayQueryParameters3D.create(from,to,1)
	return actor.get_world_3d().direct_space_state.intersect_ray(query).is_empty()
