class_name GrowthHUD
extends MutantHUD

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Begin a new M26 expedition?"
	reset_confirm.dialog_text="Start a fresh M26 profile? Your M25 source save will remain unchanged."
	import_confirm.title="M25 progress is imported automatically"
	import_confirm.dialog_text="M26 safely imports valid M25 progress into its separate schema-260 save when it loads. The M25 source remains unchanged."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M25":label.text="PRIMALBOUND / M26"
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text.find("Import M24")>=0:button.visible=false
	set_status("M26 / Growth & Prime. Visit the physical Sanctuary focus in Mosswatch to review Bones upgrades or awaken eligible creatures.")
	_button(pause_menu,"QUICK GEAR GUIDE",func():open_growth_guide())

func open_growth_guide()->void:
	var body:=_service_title("QUICK GUIDE / GEAR & COMPANION GROWTH")
	_label(body,"Growth is individual. Combat and returned Lodge missions train your active companions. Bones upgrades are reviewed before any stockpile is spent.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"Milestone bonuses come from the Growth Catalog. Prime awakening unlocks at 75% growth and costs 10 Prime Essence; it preserves genes, mutations and lineage.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"BETTER GEAR / QUICK GUIDE",14,PrimalPalette.AMBER)
	_label(body,"Clear a campaign tier to unlock its companion gear. At the Mosswatch Companion Armoury, craft Fang for attack, Carapace for health, or Talisman for both using Expedition Coins and materials. Equip items yourself or choose Auto-Equip Best; gear stays with its owner.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"Mutant Guardian victories each award one guaranteed set piece. Check the Field Guide for each set’s source; collect three matching pieces for its full set effect.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(body,"CLOSE",func():modal.hide())

func open_growth_focus()->void:
	if not adventure.fstate is GrowthState:return
	var state:=adventure.fstate as GrowthState
	var body:=_service_title("MOSSWATCH / GROWTH & PRIME FOCUS")
	_label(body,"Shared stockpile: %d Bones · %d Prime Essence"%[state.wallet_count("bones"),state.wallet_count("prime_essence")],14,PrimalPalette.AMBER)
	_label(body,"Each growth percent costs current growth × 110 Bones. Review the full cost before applying; Upgrade All commits every eligible creature together.",11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for id in state.owned_creature_ids():
		var record:=state.creature(str(id));var growth:=int(record.get("growth",0));var xp:=state.growth_xp(str(id))
		var bonuses:=GrowthCatalog.milestone_bonuses(growth)
		_label(body,"%s · %d%% %s · training %d XP · +%d%% ATK / +%d%% HP"%[str(record.get("display_name",id)),growth,GrowthCatalog.growth_band(growth,bool(record.get("prime",false))),xp,int(bonuses.attack_pct),int(bonuses.health_pct)],12)
		var row:=HBoxContainer.new();body.add_child(row)
		for amount in [1,10]:
			var button:=Button.new();button.text="+%d%% Growth"%amount;button.disabled=growth>=100
			button.pressed.connect(func():_review_growth(str(id),amount));row.add_child(button)
		var prime:=Button.new();prime.text="AWAKEN PRIME · 10 ESSENCE" if not record.get("prime",false) else "PRIME AWAKENED"
		prime.disabled=bool(record.get("prime",false)) or growth<75
		prime.pressed.connect(func():_review_prime(str(id)));row.add_child(prime)
	_button(body,"UPGRADE ALL +1%",func():_review_upgrade_all(1))
	_button(body,"UPGRADE ALL +10%",func():_review_upgrade_all(10))
	_button(body,"CLOSE",func():modal.hide())

func _review_growth(id:String,amount:int)->void:
	var state:=adventure.fstate as GrowthState;var quote:=state.quote_growth(id,amount)
	if not quote.ok:_show_growth_message(str(quote.reason));return
	var body:=_service_title("REVIEW GROWTH ORDER")
	_label(body,"%s: %d%% → %d%%\nCost: %d Bones\nCurrent shared Bones: %d"%[id,int(quote.growth),int(quote.next_growth),int(quote.cost),state.wallet_count("bones")],14)
	_button(body,"CONFIRM / SPEND %d BONES"%int(quote.cost),func():
		var result:Dictionary=adventure.growth_action("growth",id,amount,str(quote.token))
		if result.ok:open_growth_focus()
		else:_show_growth_message(str(result.reason)))
	_button(body,"CANCEL",func():open_growth_focus())

func _review_upgrade_all(amount:int)->void:
	var state:=adventure.fstate as GrowthState;var quote:=state.quote_upgrade_all(amount)
	if not quote.ok:_show_growth_message(str(quote.reason));return
	var body:=_service_title("REVIEW UPGRADE ALL")
	_label(body,"Eligible creatures: %d\nTotal cost: %d Bones\nCurrent shared Bones: %d\nAll increases commit in one save."%[quote.ids.size(),int(quote.cost),state.wallet_count("bones")],14)
	_button(body,"CONFIRM / SPEND %d BONES"%int(quote.cost),func():
		var result:Dictionary=adventure.growth_action("upgrade_all","",amount,str(quote.token))
		if result.ok:open_growth_focus()
		else:_show_growth_message(str(result.reason)))
	_button(body,"CANCEL",func():open_growth_focus())

func _review_prime(id:String)->void:
	var state:=adventure.fstate as GrowthState;var record:=state.creature(id)
	var review_token:=state.prime_review_token(id)
	var body:=_service_title("REVIEW PRIME AWAKENING")
	_label(body,"%s at %d%% growth\nCost: %d Prime Essence\nCombat uplift: +15%% attack / +20%% health\nGenes, mutations, origin and lineage remain unchanged."%[str(record.get("display_name",id)),int(record.get("growth",0)),GrowthCatalog.PRIME_ESSENCE_COST],14)
	_button(body,"CONFIRM AWAKENING",func():
		var result:Dictionary=adventure.growth_action("prime",id,0,review_token)
		if result.ok:open_growth_focus()
		else:_show_growth_message(str(result.reason)))
	_button(body,"CANCEL",func():open_growth_focus())

func _show_growth_message(message:String)->void:
	var body:=_service_title("GROWTH REVIEW")
	_label(body,message,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(body,"BACK TO GROWTH FOCUS",func():open_growth_focus())
