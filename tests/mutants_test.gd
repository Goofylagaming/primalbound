extends Node

var checks:=0
var failures:Array[String]=[]
func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func m24_source()->Dictionary:
	var state:=MissionLodgeState.new();state.unlocked_companions=["ember","cinder","tide"]
	state.companion_xp={"ember":0,"cinder":1520,"tide":800};state.active_companion="cinder";state.frontier=5001
	state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0];state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	var m21:={"version":211,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}
	var m22:=CompanionPartySave.migrate_m21(m21);var m23:=NurserySave.migrate_m22(m22)
	return GeneticsSave.migrate_m23(m23)

func bind_victory(state:MutantState,boss_id:String,tier:int,token:String,reward:Dictionary)->bool:
	reward.boss_id=boss_id;reward.tier=tier;reward.encounter_token=token
	return state.begin_mutant_encounter(boss_id,tier,token) and state.mark_mutant_encounter_defeated(boss_id,tier,token)

func _ready()->void:
	var source:=m24_source()
	check(GeneticsSave.valid(source),"M24 migration source matches the verified schema-240 baseline")
	var source_text:=JSON.stringify(source)
	var migrated:=MutantSave.migrate_m24(source)
	check(MutantSave.valid(migrated) and int(migrated.version)==250,"M24 source migrates to isolated schema 250")
	check(JSON.stringify(source)==source_text and source.state.genetics.dna_claims.is_empty(),"M25 migration leaves the M24 source unchanged")
	check(migrated.state.genetics.dna.values().all(func(value):return int(value)==0) and migrated.state.genetics.dna_claims.is_empty(),"M24 migration does not invent historical DNA or first-clear claims")
	var data:Dictionary=migrated.state.duplicate(true);var state:=MutantState.new();state.restore(data);state.frontier=5001
	check(MutantCatalog.BOSS_IDS.size()==6 and MutantCatalog.all_profiles().size()==6,"all six canonical Mutant Guardian profiles exist")
	var ids:=MutantCatalog.BOSS_IDS
	var profiles:=MutantCatalog.all_profiles()
	check(profiles.all(func(profile):return profile.has_all(["display_name","region","unlock_frontier","threat","reward_bonus","special","ability_name","source_sets","home_biome"])),"all profiles expose the frozen M25 catalog contract")
	check([int(MutantCatalog.profile(ids[0]).frontier),int(MutantCatalog.profile(ids[1]).frontier),int(MutantCatalog.profile(ids[2]).frontier),int(MutantCatalog.profile(ids[3]).frontier),int(MutantCatalog.profile(ids[4]).frontier),int(MutantCatalog.profile(ids[5]).frontier)]==[1001,1001,2001,3001,4001,5001],"all frozen Guardian frontier gates match M24 DNA blueprints")
	check([float(MutantCatalog.profile(ids[0]).threat),float(MutantCatalog.profile(ids[1]).threat),float(MutantCatalog.profile(ids[2]).threat),float(MutantCatalog.profile(ids[3]).threat),float(MutantCatalog.profile(ids[4]).threat),float(MutantCatalog.profile(ids[5]).threat)]==[1.42,1.49,1.46,1.55,1.48,1.52],"all six threat scalars match the implementation freeze")
	check([MutantCatalog.hybrid_dna_amount(ids[0]),MutantCatalog.hybrid_dna_amount(ids[1]),MutantCatalog.hybrid_dna_amount(ids[2]),MutantCatalog.hybrid_dna_amount(ids[3]),MutantCatalog.hybrid_dna_amount(ids[4]),MutantCatalog.hybrid_dna_amount(ids[5])]==[6,8,10,12,14,16],"first-clear DNA amounts are exactly the corresponding hybrid requirements")
	check(MutantRewardState.can_start_mutant(state,ids[0],6,1).ok,"earned Tier 6 may start a Tier 6 first clear")
	check(not MutantRewardState.can_start_mutant(state,ids[0],7,1).ok,"an unearned tier cannot start a Guardian hunt")
	check(not MutantRewardState.can_start_mutant(state,ids[0],6,0).ok,"full companion gear storage blocks the hunt before combat")
	var gate_state:=MutantState.new();gate_state.restore(data);gate_state.frontier=3999
	check(not MutantRewardState.can_start_mutant(gate_state,ids[4],4,1).ok,"unmet per-mutant frontier gate rejects Void Stalker")

	var rng:=RandomNumberGenerator.new();rng.seed=25001
	var shared_counts:Dictionary={"twinfang":0,"lifebloom":0};var slot_counts:Dictionary={"fang":0,"carapace":0,"talisman":0};rng.seed=25025
	for _draw in 600:
		var draw:=MutantCatalog.reward_for("rex-raptor-chimera",6,rng);shared_counts[str(draw.set_id)]+=1
		if draw.set_id=="twinfang":slot_counts[str(draw.slot)]+=1
	check(shared_counts=={"twinfang":287,"lifebloom":313},"seeded 50/50 Chimera source fixture matches its exact deterministic counts")
	check(slot_counts=={"fang":95,"carapace":99,"talisman":93},"seeded 1/3 Twinfang slot fixture matches its exact deterministic counts")
	var first:=MutantRewardState.preview_reward(state,"two-headed-tyrant",6,rng)
	check(int(first.bones)==floori(500.0*6*1.48) and int(first.mutation_shards)==10 and int(first.ancient_fragments)==3,"reward currency formulas round down and use the frozen scalar")
	check(bool(first.first_clear) and int(first.dna)==6 and int(first.prime_essence)==1,"first clear grants exact Twin Rex DNA and one Prime Essence")
	var before_bones:=state.wallet_count("bones");var first_result:Dictionary={"ok":false}
	check(bind_victory(state,"two-headed-tyrant",6,"m25_test_encounter_token_0000001",first),"test encounter enters the defeated terminal state before reward review")
	first_result=MutantRewardState.commit_mutant_victory(state,"two-headed-tyrant",6,"m25_test_encounter_token_0000001",first)
	check(first_result.ok and state.wallet_count("bones")==before_bones+int(first.bones),"finalized victory commits all first-clear rewards")
	check(state.dna_count("twin-rex")==6 and state.dna_claimed("twin-rex") and state.wallet_count("prime_essence")==1,"DNA claim is recorded once and first-clear Prime Essence is paid")
	check(state.gear_used()==1 and str(state.gear_item(str(first_result.gear_uid)).set_id)==str(first.set_id),"victory guarantees one UID set piece from an eligible source")
	var replay:=MutantRewardState.preview_reward(state,"two-headed-tyrant",6,rng)
	check(not replay.first_clear and int(replay.dna)==0 and int(replay.prime_essence)==0,"replay wins never pay DNA or Prime Essence")
	check(bind_victory(state,"two-headed-tyrant",6,"m25_test_encounter_token_0000002",replay),"replay test encounter records its own defeated token")
	var replay_result:=MutantRewardState.commit_mutant_victory(state,"two-headed-tyrant",6,"m25_test_encounter_token_0000002",replay)
	check(replay_result.ok and state.dna_count("twin-rex")==6 and state.wallet_count("prime_essence")==1,"replay victory awards other loot without changing first-clear resources")
	var before_replay:=state.wallet_count("bones")
	check(not MutantRewardState.commit_mutant_victory(state,"two-headed-tyrant",6,"m25_test_encounter_token_0000002",replay).ok and state.wallet_count("bones")==before_replay,"consumed victory token cannot pay twice")
	var bad:=MutantRewardState.preview_reward(state,"abyss-splicer",6,rng);bad.set_id="twinfang"
	var before_items:=state.gear_used()
	check(bind_victory(state,"abyss-splicer",6,"m25_test_encounter_token_0000003",bad),"wrong-source fixture has a live defeated encounter")
	check(not MutantRewardState.commit_mutant_victory(state,"abyss-splicer",6,"m25_test_encounter_token_0000003",bad).ok and state.gear_used()==before_items,"wrong-source set pieces reject without partial reward mutation")
	var spoof:=MutantRewardState.preview_reward(state,"ironjaw-abomination",6,rng);spoof.boss_id="ironjaw-abomination";spoof.encounter_token="forged-victory-token-0000000000"
	check(not MutantRewardState.commit_mutant_victory(state,"ironjaw-abomination",6,"forged-victory-token-0000000000",spoof).ok,"a caller cannot mint rewards without matching live defeated state")
	var wrong_token_state:=MutantState.new();wrong_token_state.restore(data);wrong_token_state.frontier=5001
	var wrong_token_reward:=MutantRewardState.preview_reward(wrong_token_state,"ironjaw-abomination",6,rng)
	wrong_token_reward.boss_id="ironjaw-abomination";wrong_token_reward.tier=6;wrong_token_reward.encounter_token="m25_test_encounter_token_0000004"
	wrong_token_state.begin_mutant_encounter("ironjaw-abomination",6,"m25_test_encounter_token_0000004");wrong_token_state.mark_mutant_encounter_defeated("ironjaw-abomination",6,"m25_test_encounter_token_0000004")
	check(not MutantRewardState.commit_mutant_victory(wrong_token_state,"ironjaw-abomination",6,"m25_test_encounter_token_0000005",wrong_token_reward).ok,"reward review rejects a mismatched encounter token")
	var capped_state:=MutantState.new();capped_state.restore(data);capped_state.frontier=5001
	var capped_reward:=MutantRewardState.preview_reward(capped_state,"ironjaw-abomination",6,rng)
	bind_victory(capped_state,"ironjaw-abomination",6,"m25_test_encounter_token_0000006",capped_reward)
	capped_state.creature_wallet.bones=int(MissionLodgeCatalog.WALLET_CAPS.bones)-int(capped_reward.bones)+1
	var capped_bones:int=capped_state.wallet_count("bones");var capped_shards:int=capped_state.wallet_count("mutation_shards");var capped_gear:int=capped_state.gear_used();var capped_wins:int=capped_state.mutant_rewards.mutant_victories.size()
	var capped_result:=MutantRewardState.commit_mutant_victory(capped_state,"ironjaw-abomination",6,"m25_test_encounter_token_0000006",capped_reward)
	check(not capped_result.ok and capped_state.wallet_count("bones")==capped_bones and capped_state.wallet_count("mutation_shards")==capped_shards and capped_state.gear_used()==capped_gear and capped_state.mutant_rewards.mutant_victories.size()==capped_wins and not capped_state.dna_claimed("ironjaw"),"wallet-cap rejection leaves currencies, DNA, gear and research unchanged")
	var gear_full:=MutantState.new();gear_full.restore(data);gear_full.frontier=5001
	var gear_reward:=MutantRewardState.preview_reward(gear_full,"ironjaw-abomination",6,rng)
	bind_victory(gear_full,"ironjaw-abomination",6,"m25_test_encounter_token_0000007",gear_reward)
	for i in CompanionPartyState.GEAR_CAPACITY:gear_full.companion_gear.items["fixture-%03d"%i]={}
	var gear_before_bones:int=gear_full.wallet_count("bones");var gear_before_shards:int=gear_full.wallet_count("mutation_shards");var gear_before_wins:int=gear_full.mutant_rewards.mutant_victories.size()
	var gear_result:=MutantRewardState.commit_mutant_victory(gear_full,"ironjaw-abomination",6,"m25_test_encounter_token_0000007",gear_reward)
	check(not gear_result.ok and gear_full.wallet_count("bones")==gear_before_bones and gear_full.wallet_count("mutation_shards")==gear_before_shards and gear_full.mutant_rewards.mutant_victories.size()==gear_before_wins and gear_full.gear_used()==CompanionPartyState.GEAR_CAPACITY,"gear-cap rejection leaves currencies, DNA and victory record unchanged")
	check(MutantSave.valid({"version":250,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}),"M25 save validates exact rewards, research, DNA and set UID links")

	var standard:=CompanionGearCatalog.template("fang_t6");var twinfang:=CompanionGearCatalog.set_template("twinfang","fang",6)
	check(int(twinfang.attack_pct)==int(standard.attack_pct)+2,"Twinfang Fang adds exactly two Attack percentage points")
	var iron:=CompanionGearCatalog.set_template("ironhide","carapace",6);var plain_hp:=CompanionGearCatalog.template("carapace_t6")
	check(int(iron.health_pct)==int(plain_hp.health_pct)+3,"Ironhide Carapace adds exactly three HP percentage points")
	var venom:=CompanionGearCatalog.set_template("venomheart","talisman",6);var plain_talisman:=CompanionGearCatalog.template("talisman_t6")
	check(int(venom.attack_pct)==int(plain_talisman.attack_pct)+1 and int(venom.health_pct)==int(plain_talisman.health_pct)+1,"Venomheart Talisman adds one point to Attack and HP")
	check(MutantSetRuntime.two_piece_bonus("twinfang",2).attack_pct==12.0 and MutantSetRuntime.two_piece_bonus("ironhide",2).health_pct==15.0 and MutantSetRuntime.two_piece_bonus("venomheart",2)=={"attack_pct":8.0,"health_pct":8.0} and MutantSetRuntime.two_piece_bonus("lifebloom",2).health_pct==12.0,"all four two-piece effects use the fixed bonuses")
	check(MutantSetRuntime.direct_bonus("twinfang",3,3,100.0)==25.0 and MutantSetRuntime.direct_bonus("twinfang",3,2,100.0)==0.0,"Twinfang procs exactly every third qualifying direct attack")
	check(MutantSetRuntime.direct_bonus("venomheart",3,1,100.0)==12.0 and MutantSetRuntime.direct_bonus("venomheart",2,1,100.0)==0.0,"Venomheart grants immediate direct bonus without a two-piece proc")
	check(MutantSetRuntime.incoming_multiplier("ironhide",3,true)==0.90 and MutantSetRuntime.incoming_multiplier("ironhide",3,false)==1.0,"Ironhide reduces only direct incoming enemy attacks")
	check(MutantSetRuntime.lifebloom_heal("lifebloom",3,500.0,true)==10 and MutantSetRuntime.lifebloom_heal("lifebloom",3,500.0,false)==0,"Lifebloom has a 2% heal and respects its cooldown")

	state.creature_wallet.bones+=3560;state.creature_wallet.mutation_shards+=10
	var quote:=state.forge_quote("twin-rex");var forged:=state.forge_hybrid("twin-rex",str(quote.token))
	check(forged.ok and state.owns_hybrid_species("hybrid-twin-rex"),"M25 first-clear DNA flows into the existing M24 Genetics Lab forge")
	check(state.genetics.dna_claims.size()==1 and str(state.genetics.dna_claims[0])=="mutant-firstclear:twin-rex","existing Lab ledger keeps canonical first-clear identity")
	check(MutantSave.valid({"version":250,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}),"M24 DNA forge output remains valid inside M25")
	var save:=MutantSave.new();var path:="user://m25_separate_process.json"
	check(save.write_save({"version":250,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()},path),"valid M25 encounter/reward profile is written for separate process reload")
	if failures.is_empty():
		print("[Primalbound World] M25 MUTANTS PASS: %d checks"%checks)
		print("[Primalbound World] M25 REWARDS PASS: first-clear, replay, cap, source and idempotency checks")
		print("[Primalbound World] M25 SETS PASS: item premiums and complete 2/3-piece runtime edge checks")
		print("[Primalbound World] M25 INTEGRATION PASS: Guardian DNA → existing Lab → existing forge")
		print("[Primalbound World] M25 PERSISTENCE PASS: schema 250 and first-clear records saved")
	for failure in failures:print("M25 failure: "+failure)
	get_tree().quit(1 if not failures.is_empty() else 0)
