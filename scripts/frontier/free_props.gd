class_name FreeProps
extends RefCounted
## CC0 KayKit Dungeon Remastered 1.0. Licence and upstream hashes ship with assets.
const FILES:={"chest":"chest.glb","reliquary":"chest_gold.glb","barrel":"barrel_large.gltf.glb","crates":"crates_stacked.gltf.glb","table":"table_long.gltf.glb","bottle":"bottle_A_green.gltf.glb","coins":"coin_stack_medium.gltf.glb","pillar":"pillar_decorated.gltf.glb","rubble":"rubble_large.gltf.glb","torch":"torch_mounted.gltf.glb","floor":"floor_tile_large.gltf.glb","wall":"wall.gltf.glb","banner":"banner_green.gltf.glb","shelf":"shelf_small.gltf.glb","trunk":"trunk_large_A.gltf.glb"}
const CACHE_KEY := "primalbound_free_prop_cache"

static func _cache() -> Dictionary:
	# SceneTree-owned cache avoids static-script self-retention during shutdown.
	var tree := Engine.get_main_loop() as SceneTree
	if tree == null: return {"bounds":{}, "scenes":{}}
	if not tree.root.has_meta(CACHE_KEY): tree.root.set_meta(CACHE_KEY,{"bounds":{}, "scenes":{}})
	return tree.root.get_meta(CACHE_KEY)

static func mesh_bounds(id: String) -> AABB:
	var cache := _cache()
	return cache.bounds.get(id,AABB())

static func release_cache() -> void:
	var tree := Engine.get_main_loop() as SceneTree
	if tree != null and tree.root.has_meta(CACHE_KEY): tree.root.remove_meta(CACHE_KEY)


static func _aabb(node: Node,transform: Transform3D=Transform3D.IDENTITY) -> AABB:
	if node is Node3D: transform=transform*node.transform
	var box:=AABB()
	if node is MeshInstance3D: box=transform*node.get_aabb()
	for child in node.get_children():
		var cb:=_aabb(child,transform)
		if cb.size.length_squared()>0: box=cb if box.size.length_squared()==0 else box.merge(cb)
	return box

static func add(parent: Node,id: String,pos: Vector3,height: float=1.0,yaw: float=0) -> Node3D:
	if not FILES.has(id): return null
	var cache := _cache()
	var scenes: Dictionary = cache.scenes
	var bounds: Dictionary = cache.bounds
	if not scenes.has(id): scenes[id]=load("res://assets/kaykit_dungeon/"+FILES[id])
	var instance: Node3D=scenes[id].instantiate()
	if not bounds.has(id): bounds[id]=_aabb(instance)
	var box: AABB=bounds[id]
	var wrapper:=Node3D.new()
	wrapper.name="KayKit_"+id
	parent.add_child(wrapper)
	wrapper.add_child(instance)
	var factor:=height/maxf(box.size.y,0.001)
	instance.scale=Vector3.ONE*factor
	instance.position=Vector3(-box.get_center().x,-box.position.y,-box.get_center().z)*factor
	wrapper.position=pos
	wrapper.rotation.y=yaw
	wrapper.set_meta("cc0_prop",id)
	return wrapper
