class_name FrontierStrongholdHUD
extends FrontierSiegeHUD

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M15 expedition?";reset_confirm.dialog_text="Reset M15 strongholds and tiered arsenal? M14 remains unchanged."
 import_confirm.title="Import your M14 expedition?";import_confirm.dialog_text="Replace M15 with a copy of M14? Settlements, raids, storage, trade, gear and mounts carry forward. Original M14 bytes remain unchanged."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m14())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M13 progress...":b.text="Import M14 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M14":l.text="PRIMALBOUND / M15"
 set_status("M15 / Strongholds & Style: walls, watchtowers, repair crews and a ten-tier melee arsenal.")
func open_village()->void:
 if not _may_open():return
 var s:=adventure.fstate as FrontierStrongholdState;var style:=FrontierTradeCatalog.style_for_map(s.active_map_id());var body:=_service_title("%s STRONGHOLD / %s"%[ExpeditionCatalog.TOWNS[adventure.region],style.name]);village_active=true;village_summary=_label(body,"",15,PrimalPalette.AMBER_PALE)
 var row:=HBoxContainer.new();body.add_child(row)
 for page in ["build","people","stock","network","trade","industry","defense","stronghold"]:_button(row,{"build":"Build","people":"Residents","stock":"Stock","network":"Network","trade":"Caravans","industry":"Specialists","defense":"Defence","stronghold":"Stronghold"}[page],_change_page.bind(page))
 var near:bool=adventure.village_near()
 if not near:_label(body,"Stronghold construction requires the local Homestead Board.",12)
 match village_page:
  "build":_build_page(body,s,near)
  "people":_people_page(body,s,near)
  "stock":_stock_page(body,s,near)
  "network":_network_page_m13(body,s)
  "trade":_trade_page(body,s,near)
  "industry":_industry_page(body,s,near)
  "defense":_defense_page(body,s,near)
  "stronghold":_stronghold_page(body,s,near)
 refresh()
func _stronghold_page(body:VBoxContainer,s:FrontierStrongholdState,near:bool)->void:
 var style:=FrontierTradeCatalog.style_for_map(s.active_map_id());_label(body,"FORTIFY %s"%str(style.name).to_upper(),18,style.banner)
 _label(body,"Walls %d/%d / Towers %d/%d / Guard posts %d/%d / Repair crew %d/%d"%[s.wall_count(),FrontierStrongholdCatalog.WALL_SLOTS,s.tower_count(),FrontierStrongholdCatalog.TOWER_SLOTS,s.guard_posts(),FrontierStrongholdCatalog.MAX_GUARD_POSTS,s.repairers().size(),FrontierStrongholdCatalog.MAX_REPAIRERS],13,PrimalPalette.AMBER_PALE)
 _label(body,"Walls reduce breach damage. Watchtowers add automatic raid volleys. Guard posts add guard slots. Repair crews restore integrity during raids.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 for i in range(FrontierStrongholdCatalog.WALL_SLOTS):
  if not (s._ensure_stronghold(s.active_map_id()).walls as Array).has(i):
   var b:=_button(body,"Build wall section %d / %s"%[i+1,FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.WALL_COST)],_stronghold_action.bind("wall",i));b.disabled=not near
 for i in range(FrontierStrongholdCatalog.TOWER_SLOTS):
  if not (s._ensure_stronghold(s.active_map_id()).towers as Array).has(i):
   var b:=_button(body,"Build watchtower %d / %s"%[i+1,FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.TOWER_COST)],_stronghold_action.bind("tower",i));b.disabled=not near or s.wall_count()<2
 if s.guard_posts()<FrontierStrongholdCatalog.MAX_GUARD_POSTS:
  var post:=_button(body,"Upgrade guard posts / %s"%FrontierStrongholdCatalog.cost_text(FrontierStrongholdCatalog.GUARD_POST_COST),_stronghold_action.bind("post",0));post.disabled=not near
 _label(body,"REPAIR CREW",14,PrimalPalette.AMBER)
 var crew:=s.repairers()
 for id in SettlementCatalog.PEOPLE:
  if not s.villagers.has(id):continue
  var row:=HBoxContainer.new();body.add_child(row);_label(row,id,13).custom_minimum_size.x=110
  if crew.has(id):_button(row,"Release repairer",_repair_toggle.bind(id,false)).disabled=not near or adventure.raid_active
  else:_button(row,"Assign repairer",_repair_toggle.bind(id,true)).disabled=not near or adventure.raid_active or crew.size()>=FrontierStrongholdCatalog.MAX_REPAIRERS
func _stronghold_action(action:String,index:int)->void:
 adventure.stronghold_action(action,index);open_village()
func _repair_toggle(id:String,enabled:bool)->void:
 adventure.repair_action(id,enabled);open_village()
func open_upgrades()->void:
 super.open_upgrades();var s:=adventure.fstate as FrontierStrongholdState
 var note:=_label(modal_content,"M15 arsenal: nine melee weapon families and matching armour across Tiers 1–10. New tiers unlock every 1,000 campaign stages; future Ranged/Magic classes will use the same equipment framework.",12,PrimalPalette.AMBER_PALE);note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;modal_content.move_child(note,1)
func refresh()->void:
 super.refresh()
 if village_active and modal.visible and adventure.fstate is FrontierStrongholdState and is_instance_valid(village_summary):
  var s:=adventure.fstate as FrontierStrongholdState;village_summary.text+="\nStronghold: %d walls / %d towers / %d guard posts / %d repairers"%[s.wall_count(),s.tower_count(),s.guard_posts(),s.repairers().size()]
