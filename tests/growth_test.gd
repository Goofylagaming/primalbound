extends Node

func m24_source()->Dictionary:
	var state:=MissionLodgeState.new();state.unlocked_companions=["ember","cinder","tide"]
	state.companion_xp={"ember":0,"cinder":1520,"tide":800};state.active_companion="cinder";state.frontier=5001
	state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0];state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	var m21:={"version":211,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}
	var m22:=CompanionPartySave.migrate_m21(m21);var m23:=NurserySave.migrate_m22(m22)
	return GeneticsSave.migrate_m23(m23)

func _ready()->void:
	var ok:=true
	var milestones:=GrowthCatalog.milestone_bonuses(25)
	ok=ok and milestones.attack_pct==4 and milestones.health_pct==17 and GrowthCatalog.PRIME_ESSENCE_COST==10
	var state:=GrowthState.new();state.active_party=["ember"]
	state.creature_wallet.bones=100000
	var initial_growth:=int(state.creatures.ember.growth)
	var quote:=state.quote_growth("ember",1)
	ok=ok and quote.ok and int(quote.cost)==initial_growth*110
	var upgraded:=state.apply_growth_quote(quote,str(quote.token))
	ok=ok and upgraded.ok and int(state.creatures.ember.growth)==initial_growth+1 and state.wallet_count("bones")==100000-int(quote.cost)
	var stale:=state.quote_growth("ember",1);state.frontier+=1
	var stale_result:=state.apply_growth_quote(stale,str(stale.token))
	ok=ok and not stale_result.ok and int(state.creatures.ember.growth)==initial_growth+1
	state.frontier-=1
	var all_quote:=state.quote_upgrade_all(10);state.creature_wallet.bones=0
	var insufficient:=state.apply_growth_quote(all_quote,str(all_quote.token))
	ok=ok and all_quote.ok and not insufficient.ok and int(state.creatures.ember.growth)==initial_growth+1
	state.creature_wallet.bones=100000;state.creature_wallet.prime_essence=10
	var record_before:Dictionary=state.creatures.ember.duplicate(true)
	state.creatures.ember.growth=74
	var locked_prime:=state.awaken_prime("ember",state.prime_review_token("ember"))
	ok=ok and not locked_prime.ok and state.wallet_count("prime_essence")==10
	var stale_prime_token:=state.prime_review_token("ember")
	state.creatures.ember.growth=75
	var stale_prime:=state.awaken_prime("ember",stale_prime_token)
	ok=ok and not stale_prime.ok and state.wallet_count("prime_essence")==10
	var genes_before:Variant=state.creatures.ember.genes.duplicate(true);var mutations_before:Variant=state.creatures.ember.mutations.duplicate(true)
	var parents_before:Variant=state.creatures.ember.parents.duplicate(true);var generation_before:=int(state.creatures.ember.generation)
	var prime:=state.awaken_prime("ember",state.prime_review_token("ember"))
	ok=ok and prime.ok and state.creatures.ember.prime and state.wallet_count("prime_essence")==0
	ok=ok and genes_before==state.creatures.ember.genes and mutations_before==state.creatures.ember.mutations and parents_before==state.creatures.ember.parents and generation_before==int(state.creatures.ember.generation) and record_before.has("origin")
	var xp_before:=state.growth_xp("ember");state.award_growth_xp("combat")
	ok=ok and state.growth_xp("ember")==xp_before+GrowthCatalog.xp_for_event("combat")
	var m24:=m24_source()
	if not GeneticsSave.valid(m24):
		print("FAIL: M24 test fixture was rejected")
		get_tree().quit(1);return
	var m25:=MutantSave.migrate_m24(m24)
	if not MutantSave.valid(m25):
		print("FAIL: M25 test fixture migration was rejected")
		get_tree().quit(1);return
	var source_path:="user://m25_progress.json"
	if not MutantSave.new().write_save(m25,source_path):
		print("FAIL: M25 test fixture write was rejected: "+MutantSave.new().last_error)
		get_tree().quit(1);return
	var source_before:=FileAccess.get_file_as_string(source_path)
	var growth_store:=GrowthSave.new();var migrated:=growth_store.load_save()
	if not GrowthSave.valid(migrated):
		print("FAIL: M25 migration was rejected: "+growth_store.last_error)
		get_tree().quit(1);return
	ok=ok and int(migrated.version)==GrowthSave.GROWTH_VERSION
	var original:=MutantSave.new().load_save(source_path)
	ok=ok and MutantSave.valid(original) and int(original.version)==MutantSave.MUTANT_VERSION and FileAccess.get_file_as_string(source_path)==source_before
	var invalid:=migrated.duplicate(true);invalid["state"]["growth_training_xp"]["ember"]=-1
	ok=ok and not GrowthSave.valid(invalid)
	var persisted:=GrowthState.new();persisted.restore(state.snapshot())
	var separate_path:="user://m26_separate_process.json"
	var separate_data:=migrated.duplicate(true);separate_data.state=persisted.snapshot();separate_data.version=GrowthSave.GROWTH_VERSION
	var separate_store:=GrowthSave.new();var separate_saved:=separate_store.write_save(separate_data,separate_path)
	if not separate_saved:
		var base:=separate_data.duplicate(true);base.version=MutantSave.MUTANT_VERSION;base.state.erase("growth_training_xp")
		print("M26 detail / separate save: "+separate_store.last_error+" / M25-base="+str(MutantSave.valid(base))+" / xp="+str(separate_data.state.get("growth_training_xp",{}))+" / creatures="+str(separate_data.state.get("creatures",{}).keys()))
	print("M26 detail / catalog=%s growth_quote=%s upgraded=%s stale=%s all=%s prime=%s xp=%s m25_valid=%s source_unchanged=%s malformed_rejected=%s separate_saved=%s"%[str(milestones.attack_pct==4 and milestones.health_pct==17),str(quote.ok and int(quote.cost)==initial_growth*110),str(upgraded.ok and int(state.creatures.ember.growth)==initial_growth+1),str(not stale_result.ok),str(all_quote.ok and not insufficient.ok),str(prime.ok and bool(state.creatures.ember.prime)),str(state.growth_xp("ember")==xp_before+GrowthCatalog.xp_for_event("combat")),str(MutantSave.valid(original)),str(FileAccess.get_file_as_string(source_path)==source_before),str(not GrowthSave.valid(invalid)),str(separate_saved)])
	ok=ok and separate_saved
	print("[Primalbound World] M26 GROWTH PASS: milestones, quotes, atomic spending, Prime, XP and safe migration" if ok else "FAIL: M26 growth and migration")
	get_tree().quit(0 if ok else 1)
