class_name SquadEnemy
extends FrontierEnemy
var stagger_remaining := 0.0
var slow_remaining := 0.0
var status_ring: MeshInstance3D

func _ready() -> void:
	super._ready()
	status_ring=MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius=0.85 if not boss else 1.25
	ring.outer_radius=ring.inner_radius+0.12
	status_ring.mesh=ring
	status_ring.position.y=0.08
	status_ring.scale.y=0.16
	status_ring.material_override=PrimalPalette.material(Color("79c8bf"))
	status_ring.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(status_ring)
	status_ring.hide()

func movement_multiplier() -> float:
	return 0.5 if slow_remaining>0 else 1.0

func stagger() -> void:
	if dead: return
	stagger_remaining=0.65 if boss else 1.5
	# A successful interrupt cancels damage, not just its animation.
	melee_pending=false;melee_clock=0;windup=0
	warning_ring.hide()
	stomp_cooldown=maxf(stomp_cooldown,3.0)
	cooldown=maxf(cooldown,0.8)
	visual.cancel_action()
	visual.action("hit",0.35)

func hamstring() -> void:
	if not dead: slow_remaining=4.0

func clear_effects() -> void:
	stagger_remaining=0;slow_remaining=0
	if is_instance_valid(status_ring): status_ring.hide()

func effect_text() -> String:
	if stagger_remaining>0: return "STAGGERED %.1fs" % stagger_remaining
	if slow_remaining>0: return "SLOWED %.1fs / 50%% movement" % slow_remaining
	return ""

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure) or adventure.transitioning: return
	slow_remaining=maxf(0,slow_remaining-delta)
	stagger_remaining=maxf(0,stagger_remaining-delta)
	# Leash resets are processed even while staggered.
	if global_position.distance_to(home)>12 or adventure.player.global_position.distance_to(home)>16:
		clear_effects()
	status_ring.visible=stagger_remaining>0 or slow_remaining>0
	if stagger_remaining>0:
		velocity.x=0;velocity.z=0
		velocity.y=-0.1 if is_on_floor() else velocity.y-24*delta
		visual.locomotion(0)
		move_and_slide()
		return
	var was_engaged := engaged
	super._physics_process(delta)
	if was_engaged and not engaged: clear_effects()

func defeat() -> void:
	clear_effects()
	super.defeat()
