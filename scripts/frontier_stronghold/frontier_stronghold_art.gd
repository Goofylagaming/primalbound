class_name FrontierStrongholdArt
extends RefCounted

static func dress(world:Node)->void:
 if world.in_dungeon:return
 var s:=world.fstate as FrontierStrongholdState;var style:=FrontierTradeCatalog.style_for_map(s.active_map_id());var art:WorldArt=world.scenery
 # Stronghold perimeter.
 for i in s._ensure_stronghold(s.active_map_id()).walls:
  var p:=FrontierStrongholdCatalog.wall_position(int(i));var root:=Node3D.new();root.position=p;root.rotation.y=FrontierStrongholdCatalog.wall_rotation(int(i));world.zone_root.add_child(root)
  for x in [-4.0,-2.0,0.0,2.0,4.0]:
   art.post(root,Vector3(x,1.25,0),0.16,2.5,style.trim)
  art.box(root,Vector3(0,1.45,0),Vector3(9.2,0.28,0.35),style.ground)
  art.box(root,Vector3(0,0.65,0),Vector3(9.2,0.20,0.30),style.trim)
 for i in s._ensure_stronghold(s.active_map_id()).towers:
  var p:=FrontierStrongholdCatalog.tower_position(int(i));var root:=Node3D.new();root.position=p;world.zone_root.add_child(root)
  for x in [-1.2,1.2]:
   for z in [-1.2,1.2]:art.post(root,Vector3(x,1.8,z),0.18,3.6,style.trim)
  art.box(root,Vector3(0,3.2,0),Vector3(3.3,0.28,3.3),style.banner)
  art.box(root,Vector3(0,3.75,0),Vector3(2.5,0.15,2.5),style.trim)
 # Model-quality pass: roofs, windows and braces on built houses/storehouses.
 for building in s.buildings:
  var p:=HomesteadCatalog.plot_position(int(building.plot));var kind:=str(building.kind);var level:=int(building.level)
  if kind in ["home","cottage","store"]:
   art.box(world.zone_root,p+Vector3(0,2.95+0.18*level,0),Vector3(6.6,0.32,5.4),style.trim)
   art.box(world.zone_root,p+Vector3(0,2.55,2.52),Vector3(1.15,0.9,0.12),style.banner)
   for x in [-2.4,2.4]:art.post(world.zone_root,p+Vector3(x,1.6,2.45),0.12,2.8,style.trim)
 world._label3("STRONGHOLD %dW / %dT / POSTS %d"%[s.wall_count(),s.tower_count(),s.guard_posts()],Vector3(-48,4.1,58),style.banner,17)
