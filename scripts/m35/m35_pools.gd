extends Node
## Bounded pools used only by M35 gameplay entry points.

const PROJECTILE_LIMIT := 48
const DAMAGE_LABEL_LIMIT := 48
var magic_projectiles: Array[MagicProjectile] = []
var ranged_projectiles: Array[RangedProjectile] = []
var damage_labels: Array[Label3D] = []

func acquire_magic_projectile() -> MagicProjectile:
	var projectile: MagicProjectile
	if not magic_projectiles.is_empty():
		projectile = magic_projectiles.pop_back()
		remove_child(projectile)
	else:
		projectile = MagicProjectile.new()
	projectile.set_meta("m35_pool_kind", "magic")
	projectile.add_to_group("magic_projectiles")
	return projectile

func acquire_ranged_projectile() -> RangedProjectile:
	var projectile: RangedProjectile
	if not ranged_projectiles.is_empty():
		projectile = ranged_projectiles.pop_back()
		remove_child(projectile)
	else:
		projectile = RangedProjectile.new()
	projectile.set_meta("m35_pool_kind", "ranged")
	projectile.add_to_group("ranged_projectiles")
	return projectile

func release_projectile(projectile: Node3D) -> void:
	if not is_instance_valid(projectile):
		return
	var kind := str(projectile.get_meta("m35_pool_kind", ""))
	if kind not in ["magic", "ranged"]:
		projectile.queue_free()
		return
	var pool_count := magic_projectiles.size() if kind == "magic" else ranged_projectiles.size()
	if pool_count >= PROJECTILE_LIMIT:
		projectile.queue_free()
		return
	if projectile.has_method("reset_for_pool"):
		projectile.call("reset_for_pool")
	for group in ["magic_projectiles", "ranged_projectiles"]:
		if projectile.is_in_group(group):
			projectile.remove_from_group(group)
	projectile.visible = false
	projectile.set_physics_process(false)
	if projectile.get_parent() != null:
		projectile.get_parent().remove_child(projectile)
	add_child(projectile)
	if kind == "magic":
		magic_projectiles.append(projectile as MagicProjectile)
	else:
		ranged_projectiles.append(projectile as RangedProjectile)

func acquire_damage_label() -> Label3D:
	var label: Label3D
	if not damage_labels.is_empty():
		label = damage_labels.pop_back()
		remove_child(label)
	else:
		label = Label3D.new()
	label.set_meta("m35_damage_label", true)
	label.visible = true
	label.modulate.a = 1.0
	return label

func release_damage_label(label: Label3D) -> void:
	if not is_instance_valid(label):
		return
	if not bool(label.get_meta("m35_damage_label", false)) or damage_labels.size() >= DAMAGE_LABEL_LIMIT:
		label.queue_free()
		return
	if label.get_parent() != null:
		label.get_parent().remove_child(label)
	label.visible = false
	add_child(label)
	damage_labels.append(label)

func pool_counts() -> Dictionary:
	return {"magic": magic_projectiles.size(), "ranged": ranged_projectiles.size(), "damage_labels": damage_labels.size()}
