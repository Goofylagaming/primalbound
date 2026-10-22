class_name AtlasCanvas
extends Control
signal region_selected(index: int)
signal waypoint_selected(point: Vector3, title: String)
var world: Node
var selected := 0
var local_map := false
var hover := -1
var font: Font
var _frame := 0.0
const OCEAN := Color("203b43")
const INK := Color("233d36")
const GOLD := Color("f3ce83")

func _ready() -> void:
	custom_minimum_size = Vector2(800,480)
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	font = ThemeDB.fallback_font

func _process(delta: float) -> void:
	_frame += delta
	if _frame>0.2:
		_frame=0
		queue_redraw()

func v(point: Vector2) -> Vector2:
	return point*size/Vector2(900,550)

func polygon(points: Array, color: Color, outline := false) -> void:
	var array := PackedVector2Array()
	for point in points: array.append(v(point))
	draw_colored_polygon(array,color)
	if outline:
		array.append(array[0])
		draw_polyline(array,Color("a9ba8f"),1.6,true)

func text_at(point: Vector2, text: String, size_px: int, color: Color) -> void:
	if color == INK:
		draw_string_outline(font,v(point),text,HORIZONTAL_ALIGNMENT_LEFT,-1,size_px,2,Color("c3cfb5"))
	draw_string(font,v(point),text,HORIZONTAL_ALIGNMENT_LEFT,-1,size_px,color)

func line(points: Array, color: Color, width: float) -> void:
	var packed := PackedVector2Array()
	for point in points: packed.append(v(point))
	draw_polyline(packed,color,width,true)

func castle(point: Vector2, color: Color) -> void:
	var p := v(point)
	draw_rect(Rect2(p-Vector2(8,4),Vector2(16,12)),color)
	for x in [-8,0,8]: draw_rect(Rect2(p+Vector2(x-2,-10),Vector2(4,6)),color)
	draw_rect(Rect2(p+Vector2(-2,1),Vector2(4,7)),INK)

func diamond(point: Vector2, color: Color, radius := 6.0) -> void:
	var p := v(point)
	draw_colored_polygon(PackedVector2Array([p+Vector2(0,-radius),p+Vector2(radius,0),p+Vector2(0,radius),p+Vector2(-radius,0)]),color)

func _draw() -> void:
	if font == null: return
	draw_rect(Rect2(Vector2.ZERO,size),OCEAN)
	for x in range(0,901,90): draw_line(v(Vector2(x,0)),v(Vector2(x,550)),Color(0.6,0.8,0.8,0.06),1)
	for y in range(0,551,55): draw_line(v(Vector2(0,y)),v(Vector2(900,y)),Color(0.6,0.8,0.8,0.06),1)
	if local_map:
		_draw_local()
		return
	# One irregular continental outline, with northern mountain spine, rivers,
	# western wastes and an offshore island chain. Geography is original.
	polygon([Vector2(90,325),Vector2(109,261),Vector2(164,224),Vector2(155,167),Vector2(211,123),Vector2(304,141),Vector2(336,99),Vector2(412,80),Vector2(455,42),Vector2(542,27),Vector2(567,63),Vector2(622,37),Vector2(694,64),Vector2(686,100),Vector2(758,120),Vector2(790,169),Vector2(745,194),Vector2(784,255),Vector2(749,286),Vector2(746,335),Vector2(699,358),Vector2(709,403),Vector2(665,430),Vector2(642,482),Vector2(594,504),Vector2(538,475),Vector2(489,508),Vector2(421,492),Vector2(396,467),Vector2(326,483),Vector2(304,452),Vector2(238,461),Vector2(210,420),Vector2(139,395),Vector2(150,362)],Color("9ba47a"),true)
	polygon([Vector2(165,224),Vector2(155,167),Vector2(211,123),Vector2(304,141),Vector2(336,175),Vector2(310,269),Vector2(240,301),Vector2(163,281)],Color("9a8060"))
	polygon([Vector2(337,103),Vector2(455,42),Vector2(542,27),Vector2(567,63),Vector2(622,37),Vector2(694,64),Vector2(686,100),Vector2(618,132),Vector2(544,141),Vector2(458,157),Vector2(379,140)],Color("c6d0bd"))
	polygon([Vector2(276,284),Vector2(342,254),Vector2(420,271),Vector2(488,303),Vector2(486,399),Vector2(422,459),Vector2(340,436),Vector2(311,370)],Color("6d9566"))
	polygon([Vector2(511,323),Vector2(587,309),Vector2(656,340),Vector2(683,387),Vector2(642,482),Vector2(594,504),Vector2(538,475)],Color("7eaa96"))
	polygon([Vector2(90,325),Vector2(109,261),Vector2(163,281),Vector2(240,301),Vector2(280,356),Vector2(238,461),Vector2(210,420),Vector2(139,395),Vector2(150,362)],Color("bcaa75"))
	for island in [Vector2(775,382),Vector2(817,432),Vector2(748,469),Vector2(835,351)]:
		polygon([island+Vector2(-21,-8),island+Vector2(-9,-28),island+Vector2(22,-17),island+Vector2(29,9),island+Vector2(6,26),island+Vector2(-26,11)],Color("899c7d"),true)
	line([Vector2(505,132),Vector2(493,200),Vector2(531,255),Vector2(522,310),Vector2(562,349),Vector2(566,386),Vector2(603,443),Vector2(594,504)],Color("385e68"),6)
	line([Vector2(566,386),Vector2(602,383),Vector2(638,413),Vector2(665,430)],Color("385e68"),3)
	line([Vector2(566,386),Vector2(536,421),Vector2(538,475)],Color("385e68"),3)
	for i in range(20):
		var p := Vector2(354+i*15,167-sin(i*0.6)*24)
		polygon([p+Vector2(-12,8),p+Vector2(0,-17),p+Vector2(13,8)],Color("727f70"))
		polygon([p+Vector2(-4,-8),p+Vector2(0,-17),p+Vector2(4,-8)],Color("d2d8c6"))
	for i in range(55):
		var p := Vector2(308+(i*37)%185,282+(i*61)%147)
		polygon([p+Vector2(-4,5),p+Vector2(0,-7),p+Vector2(4,5)],Color("4b7753"))
	for edge in CampaignCatalog.LINKS:
		var a: Vector2 = CampaignCatalog.ATLAS_POINTS[edge[0]]
		var b: Vector2 = CampaignCatalog.ATLAS_POINTS[edge[1]]
		var distance := a.distance_to(b)
		for step in range(0,int(distance),10):
			var t := step/distance
			draw_line(v(a.lerp(b,t)),v(a.lerp(b,minf(1,t+4/distance))),Color("cdbb83"),1.6,true)
	for i in range(CampaignCatalog.NAMES.size()):
		var p: Vector2 = CampaignCatalog.ATLAS_POINTS[i]
		var active := CampaignCatalog.town_open(i)
		if i == selected: draw_arc(v(p),17,0,TAU,36,GOLD,2,true)
		if i == hover: draw_circle(v(p),13,Color(1,0.9,0.6,0.15))
		if active: castle(p,Color("f4d991"))
		else: draw_circle(v(p),4.0,Color("485a4d"))
		var text: String = CampaignCatalog.TOWNS[i] if active else CampaignCatalog.NAMES[i]
		var label_p := p+Vector2(12,4) if active else p+Vector2(-27,16)
		if active:
			text_at(label_p,text,15,Color("112c28"))
			text_at(p+Vector2(-28,32),CampaignCatalog.NAMES[i],11,Color("253f33"))
			diamond(p+Vector2(-29,-20),Color("714e68"))
			draw_circle(v(p+Vector2(29,-26)),3,Color("f7e6aa"))
		else: text_at(label_p,text,10,Color("30483b"))
	text_at(Vector2(27,32),"PRIMALBOUND / FIELD ATLAS",19,Color("d9cfa7"))
	text_at(Vector2(30,490),"THE WESTERN SEA",12,Color("9cb8bc"))
	text_at(Vector2(710,520),"THE OUTER ISLES",12,Color("9cb8bc"))
	castle(Vector2(30,525),GOLD)
	text_at(Vector2(48,532),"Town",12,Color("e5dfc9"))
	diamond(Vector2(125,525),Color("c78ac0"))
	text_at(Vector2(141,532),"Dungeon",12,Color("e5dfc9"))
	draw_circle(v(Vector2(242,525)),4,GOLD)
	text_at(Vector2(258,532),"Special area",12,Color("e5dfc9"))
	text_at(Vector2(410,532),"Small dark dots = future regions / not playable yet",11,Color("b4c7bd"))
	# Compass rose in the sea.
	line([Vector2(830,70),Vector2(830,125)],Color("b9c9bf"),1)
	line([Vector2(804,98),Vector2(856,98)],Color("b9c9bf"),1)
	diamond(Vector2(830,98),Color("d9c58a"),8)
	text_at(Vector2(825,61),"N",14,GOLD)

func local_point(point: Vector3) -> Vector2:
	return Vector2(450+point.x*4.4,275+point.z*2.7)

func _draw_local() -> void:
	if not is_instance_valid(world): return
	var colors := [Color("78916b"),Color("9b795c"),Color("7d9c8d")]
	draw_rect(Rect2(v(Vector2(44,28)),v(Vector2(812,494))),colors[world.region])
	text_at(Vector2(70,55),CampaignCatalog.DUNGEONS[world.region] if world.in_dungeon else CampaignCatalog.NAMES[world.region],21,INK)
	text_at(Vector2(70,78),"Click a marker to set a walking destination. Town travel uses the world chart.",12,INK)
	for route in world.map_paths:
		var points: Array = []
		for point in route: points.append(local_point(point))
		line(points,Color("d3bd87"),4)
	for rect in world.scenery.obstacles:
		var p := local_point(Vector3(rect.position.x,0,rect.position.y))
		draw_rect(Rect2(v(p),v(rect.size*Vector2(4.4,2.7))),Color(0.18,0.25,0.22,0.45))
	for point in world.points:
		if not is_instance_valid(point): continue
		var p := local_point(point.position)
		match point.kind:
			"route":
				draw_circle(v(p),6,Color("aa7546"))
				text_at(p+Vector2(10,4),"%d-%d" % [point.index*10+1,point.index*10+10],12,INK)
			"dungeon","exit":
				diamond(p,Color("714d78"),8)
				text_at(p+Vector2(10,4),"Exit" if point.kind=="exit" else "Dungeon",12,INK)
			"special","cache": diamond(p,Color("e8c56a"),8)
			"atlas": castle(p,Color("f6df9c"))
			_: draw_circle(v(p),2,INK)
	var explorer: Vector3 = world.player.global_position
	draw_circle(v(local_point(explorer)),5,Color("f8f2d2"))
	draw_arc(v(local_point(explorer)),8,0,TAU,24,INK,2,true)
	text_at(Vector2(69,508),"White = you    Gold = town / landmark    Purple = dungeon    Brown = campaign route",12,INK)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and not local_map:
		hover = _nearest_region(event.position)
		queue_redraw()
	if not event is InputEventMouseButton or event.button_index!=MOUSE_BUTTON_LEFT or not event.pressed: return
	accept_event()
	if local_map:
		var best: FrontierPoint
		var distance := 23.0
		for point in world.points:
			var d: float = v(local_point(point.position)).distance_to(event.position)
			if d < distance:
				best = point
				distance = d
		if best != null: waypoint_selected.emit(best.get_interaction_position(),best.display_name)
	else:
		var i := _nearest_region(event.position)
		if i >= 0:
			selected = i
			region_selected.emit(i)
			queue_redraw()

func _nearest_region(point: Vector2) -> int:
	var found := -1
	var distance := 33.0
	for i in range(CampaignCatalog.ATLAS_POINTS.size()):
		var d := v(CampaignCatalog.ATLAS_POINTS[i]).distance_to(point)
		if d<distance:
			found=i
			distance=d
	return found
