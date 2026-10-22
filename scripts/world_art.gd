class_name WorldArt
extends Node3D
## Original Mosswatch scenery. Collision footprints also feed the navigation bake.
var obstacles: Array[Rect2] = []
var rng := RandomNumberGenerator.new()
var material_cache: Dictionary = {}
var flames: Array[MeshInstance3D] = []
var fire_time := 0.0
var cutaways: Array[MeshInstance3D] = []

func mat(color: Color, glow := false) -> StandardMaterial3D:
	var key := color.to_html() + str(glow)
	if material_cache.has(key):
		return material_cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color.srgb_to_linear().lerp(color,0.2)
	m.roughness = 0.95
	if glow:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = 1.4
	material_cache[key] = m
	return m

func mesh_at(parent: Node3D, mesh: Mesh, pos: Vector3, color: Color) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.position = pos
	node.material_override = mat(color)
	parent.add_child(node)
	return node

func box(parent: Node3D, pos: Vector3, size: Vector3, color: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	return mesh_at(parent, mesh, pos, color)

func post(parent: Node3D, pos: Vector3, radius: float, height: float, color: Color, top := -1.0) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.bottom_radius = radius
	mesh.top_radius = radius if top < 0 else top
	mesh.height = height
	mesh.radial_segments = 7
	return mesh_at(parent, mesh, pos, color)

func block(pos: Vector3, size: Vector3) -> void:
	var body := StaticBody3D.new()
	body.name = "SolidScenery"
	body.collision_layer = 1
	body.collision_mask = 0
	body.position = pos
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	add_child(body)
	obstacles.append(Rect2(Vector2(pos.x-size.x/2,pos.z-size.z/2),Vector2(size.x,size.z)))

func rock(parent: Node3D, pos: Vector3, size: Vector3, color: Color, seed_value: int) -> MeshInstance3D:
	var random := RandomNumberGenerator.new()
	random.seed = seed_value
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rings: Array[PackedVector3Array] = []
	for ring_id in range(3):
		var ring := PackedVector3Array()
		for i in range(7):
			var a := TAU*float(i)/7.0 + 0.18*ring_id
			var radius := [0.85,1.0,0.52][ring_id] as float
			ring.append(Vector3(cos(a)*radius*random.randf_range(0.8,1.12),[0.0,0.52,0.95][ring_id],sin(a)*radius*random.randf_range(0.8,1.12))*size)
		rings.append(ring)
	for layer in range(2):
		for i in range(7):
			var j := (i+1)%7
			for v in [rings[layer][i],rings[layer+1][i],rings[layer+1][j],rings[layer][i],rings[layer+1][j],rings[layer][j]]:
				surface.add_vertex(v)
	for i in range(7):
		for v in [rings[2][i], Vector3(0,1.04*size.y,0), rings[2][(i+1)%7]]:
			surface.add_vertex(v)
	surface.generate_normals()
	var node := mesh_at(parent,surface.commit(),pos,color)
	node.material_override.cull_mode = BaseMaterial3D.CULL_DISABLED
	return node

func tree(pos: Vector3, index: int, size := 1.0) -> void:
	if pos.distance_to(Vector3(20,0,-22)) < 7.5: return
	var root := Node3D.new()
	root.position = pos
	root.scale = Vector3.ONE*size
	add_child(root)
	post(root,Vector3(0,2.4,0),0.30,4.8,Color("453a2d"),0.19)
	for i in range(3):
		var branch := post(root,Vector3((i-1)*0.45,3.2+i*0.45,0),0.13,1.4,Color("564333"),0.07)
		branch.rotation.z = -0.6 if i%2 else 0.6
	for i in range(3):
		var canopy := rock(root,Vector3((i-1)*0.7,3.5+i*0.55,0.2 if i%2 else -0.1),Vector3(1.7,1.9,1.55),[Color("285445"),Color("3f6750"),Color("577653")][(index+i)%3],index*11+i)
		cutaways.append(canopy)
	block(pos+Vector3(0,1.6,0),Vector3(0.55*size,3.2,0.55*size))

func hut(pos: Vector3, size: Vector3, title: String) -> void:
	var root := Node3D.new()
	root.position = pos
	root.name = title.replace(" ","")
	add_child(root)
	box(root,Vector3(0,1.4,0),Vector3(size.x,2.8,size.z),Color("766348"))
	for y in range(7):
		box(root,Vector3(0,0.3+y*0.4,size.z/2+0.02),Vector3(size.x,0.06,0.08),Color("57452f"))
	for x in [-size.x/2,0.0,size.x/2]:
		box(root,Vector3(x,1.5,size.z/2+0.07),Vector3(0.17,3.0,0.2),Color("3e3327"))
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var w := size.x/2+0.5
	var d := size.z/2+0.45
	var a := Vector3(-w,2.7,-d)
	var b := Vector3(w,2.7,-d)
	var c := Vector3(-w,2.7,d)
	var e := Vector3(w,2.7,d)
	var ridge1 := Vector3(0,4.4,-d)
	var ridge2 := Vector3(0,4.4,d)
	for v in [a,c,ridge2,a,ridge2,ridge1,ridge1,ridge2,e,ridge1,e,b,a,ridge1,b,c,e,ridge2]:
		surface.add_vertex(v)
	surface.generate_normals()
	var roof := mesh_at(root,surface.commit(),Vector3.ZERO,Color("294e3d"))
	roof.material_override.cull_mode = BaseMaterial3D.CULL_DISABLED
	cutaways.append(roof)
	for z in [-d,d]:
		for side in [-1,1]:
			var beam := box(root,Vector3(side*w/2,3.55,z),Vector3(sqrt(w*w+1.7*1.7),0.13,0.17),Color("9c8050"))
			beam.rotation.z = -side*atan2(1.7,w)
	box(root,Vector3(0,1.15,size.z/2+0.13),Vector3(1.15,2.2,0.12),Color("302d23"))
	for x in [-size.x/3,size.x/3]:
		box(root,Vector3(x,1.8,size.z/2+0.08),Vector3(0.7,0.7,0.1),Color("c6a559"))
		box(root,Vector3(x,1.8,size.z/2+0.15),Vector3(0.06,0.8,0.1),Color("443626"))
	block(pos+Vector3(0,1.4,0),Vector3(size.x,2.8,size.z))

func lantern(pos: Vector3) -> void:
	post(self,pos+Vector3(0,1.5,0),0.09,3.0,Color("6b5639"))
	box(self,pos+Vector3(0.28,2.95,0),Vector3(0.7,0.12,0.12),Color("806740"))
	var lamp := box(self,pos+Vector3(0.55,2.55,0),Vector3(0.3,0.45,0.3),Color("e1ac51"))
	lamp.material_override = mat(Color("e1ac51"),true)
	for y in [2.29,2.81]:
		box(self,pos+Vector3(0.55,y,0),Vector3(0.39,0.08,0.39),Color("323930"))

func build() -> void:
	name = "M3Scenery"
	rng.seed = 431
	hut(Vector3(-15,0,-8),Vector3(6,3,5),"Sanctuary Lodge")
	hut(Vector3(-23,0,3),Vector3(4,3,4),"Mara Stores")
	for i in range(12):
		var x := -24.0+i*1.6
		post(self,Vector3(x,0.85,24),0.14,1.7,Color("75664a"),0.07)
		if i < 11:
			box(self,Vector3(x+0.8,0.8,24),Vector3(1.6,0.12,0.14),Color("68583d"))
	for pos in [Vector3(-17,0,8),Vector3(-7,0,4),Vector3(7,0,-4),Vector3(16,0,-17)]:
		lantern(pos)
	for i in range(38):
		var a := float(i)*TAU/38
		var r := 25.5+rng.randf_range(-1.3,2.0)
		var p := Vector3(cos(a)*r,0,sin(a)*r)
		if p.x < -15 and p.z > 0:
			continue
		tree(p,20+i,rng.randf_range(0.8,1.2))
	for i in range(11):
		var p := Vector3(rng.randf_range(-27,27),0,rng.randf_range(-27,-17))
		if p.distance_to(Vector3(20,0,-22)) < 6.0:
			continue
		rock(self,p,Vector3(1.2,0.9,0.9),Color("747d6c"),i+120)
		block(p+Vector3(0,0.45,0),Vector3(1.8,0.9,1.5))
	for i in range(22):
		var a := TAU*i/22
		rock(self,Vector3(cos(a)*38,-1.8,sin(a)*38),Vector3(7,5+rng.randf()*6,6),Color("324c43"),i+300)
	_ground_cover()
	path_strip([Vector3(-16,0,8),Vector3(-9,0,5),Vector3(-3,0,3),Vector3(5,0,-3),Vector3(13,0,-11),Vector3(20,0,-22)])

func _ground_cover() -> void:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(3):
		var angle := i*PI/3
		var v := Vector3(cos(angle),0,sin(angle))*0.12
		for p in [-v,v,Vector3(0.08,0.6,0.07)]:
			s.add_vertex(p)
	s.generate_normals()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = s.commit()
	mm.instance_count = 1600
	for i in range(mm.instance_count):
		var p := Vector3(rng.randf_range(-28,28),0.015,rng.randf_range(-28,28))
		var size := rng.randf_range(0.45,1.0)
		# Keep the camp and central trail clear. Ground detail is decorative only.
		if (p.x < -7 and p.z > 1) or absf(p.z-(2-p.x*1.15)) < 2.6:
			size = 0.0
		mm.set_instance_transform(i,Transform3D(Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*size),p))
		mm.set_instance_color(i,Color("56714d").lerp(Color("6c8058"),rng.randf()*0.45))
	var node := MultiMeshInstance3D.new()
	node.multimesh = mm
	var m := mat(Color.WHITE).duplicate() as StandardMaterial3D
	m.vertex_color_use_as_albedo = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = m
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)

func path_strip(points: Array) -> void:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(points.size()-1):
		var a: Vector3 = points[i]
		var b: Vector3 = points[i+1]
		var side := (b-a).normalized().cross(Vector3.UP)*0.9
		for v in [a-side,b+side,a+side,a-side,b-side,b+side]:
			s.add_vertex(v+Vector3(0,0.017,0))
	s.generate_normals()
	var node := mesh_at(self,s.commit(),Vector3.ZERO,Color("756a4a"))
	node.material_override.cull_mode = BaseMaterial3D.CULL_DISABLED

func awning(pos: Vector3) -> void:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var a := Vector3(-2.7,3.0,-1.9)
	var b := Vector3(2.7,3.0,-1.9)
	var c := Vector3(-2.7,3.0,1.9)
	var d := Vector3(2.7,3.0,1.9)
	var e := Vector3(-2.7,3.8,0)
	var f := Vector3(2.7,3.8,0)
	for v in [a,e,f,a,f,b,e,c,d,e,d,f]:
		s.add_vertex(v)
	s.generate_normals()
	var node := mesh_at(self,s.commit(),pos,Color("627350"))
	node.material_override.cull_mode = BaseMaterial3D.CULL_DISABLED
	for x in [-2.7,2.7]:
		post(self,pos+Vector3(x,1.9,0),0.12,3.8,Color("685336"))

func fire(pos: Vector3) -> void:
	for i in range(6):
		var a := i*TAU/6.0
		rock(self,pos+Vector3(cos(a)*0.6,0.06,sin(a)*0.6),Vector3(0.22,0.2,0.2),Color("67685a"),i+650)
	for i in range(3):
		var log := post(self,pos+Vector3(0,0.18,0),0.12,1.05,Color("443529"))
		log.rotation = Vector3(PI/2,TAU*i/3,0)
		var flame := post(self,pos+Vector3(0.15*(i-1),0.55,0),0.19,0.8,Color("f3aa48"),0.01)
		flame.material_override = mat(Color("e99935"),true)
		flames.append(flame)

func _process(delta: float) -> void:
	fire_time += delta
	for i in range(flames.size()):
		flames[i].scale.y = 0.8 + 0.2*sin(fire_time*8+i*2.1)

func update_cutaway(camera_pos: Vector3, subjects: Array[Vector3]) -> void:
	for mesh in cutaways:
		var bounds := mesh.get_aabb()
		var center := mesh.global_transform*bounds.get_center()
		var radius := (bounds.size*mesh.global_basis.get_scale()).length()*0.45
		var occluded := false
		for subject in subjects:
			var line := subject-camera_pos
			var t := (center-camera_pos).dot(line)/maxf(line.length_squared(),0.001)
			if t > 0.0 and t < 1.0 and center.distance_to(camera_pos+line*t) < radius:
				occluded = true
				break
		mesh.visible = not occluded
