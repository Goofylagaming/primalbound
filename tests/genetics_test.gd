extends Node

var checks:=0
var failures:Array[String]=[]

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func m21_envelope()->Dictionary:
	var state:=MissionLodgeState.new();state.unlocked_companions=["ember","cinder","tide"]
	state.companion_xp={"ember":0,"cinder":1520,"tide":800};state.active_companion="cinder";state.frontier=6000
	state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0]
	state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	return {"version":211,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}

func m24_envelope(state:GeneticsState)->Dictionary:
	return {"version":GeneticsSave.GENETICS_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}

func _ready()->void:
	var m22:=CompanionPartySave.migrate_m21(m21_envelope())
	var source:=NurserySave.migrate_m22(m22)
	var source_store:=NurserySave.new();check(CompanionPartySave.valid(m22) and NurserySave.valid(source),"verified M21 → M22 → M23 source fixture validates before M24 migration")
	check(source_store.write_save(source,"user://m24_m23_source.json"),"M23 source fixture writes")
	var source_bytes:=FileAccess.get_file_as_bytes("user://m24_m23_source.json")
	var migrated:=GeneticsSave.migrate_m23(source_store.load_save("user://m24_m23_source.json"))
	check(GeneticsSave.valid(migrated) and migrated.version==240,"schema 230 migration creates a valid schema 240 profile")
	check(source_bytes==FileAccess.get_file_as_bytes("user://m24_m23_source.json"),"M24 migration leaves the M23 source bytes unchanged")
	var zero_dna:=true
	for value in migrated.state.genetics.dna.values():if int(value)!=0:zero_dna=false
	check(zero_dna and migrated.state.genetics.dna_claims.is_empty(),"M23 migration grants no historical mutant DNA or claims")
	var hybrids:=GeneticsCatalog.all_hybrids()
	check(hybrids.size()==6 and GeneticsCatalog.species_ids()==["hybrid-twin-rex","hybrid-apex-chimera","hybrid-abyss-splicer","hybrid-ironjaw","hybrid-void-stalker","hybrid-frosthowl"],"all six canonical Web hybrid IDs are registered")
	check([int(hybrids[0].stage),int(hybrids[1].stage),int(hybrids[2].stage),int(hybrids[3].stage),int(hybrids[4].stage),int(hybrids[5].stage)]==[1001,1001,2001,3001,4001,5001],"all six frontier unlocks match the frozen stage gates")
	check([int(hybrids[0].dna),int(hybrids[1].dna),int(hybrids[2].dna),int(hybrids[3].dna),int(hybrids[4].dna),int(hybrids[5].dna)]==[6,8,10,12,14,16],"DNA recipes match the six canonical costs")
	check([int(hybrids[0].shards),int(hybrids[1].shards),int(hybrids[2].shards),int(hybrids[3].shards),int(hybrids[4].shards),int(hybrids[5].shards)]==[20,35,50,65,80,95],"Mutation Shard recipes match the six canonical costs")
	check([int(hybrids[0].bones),int(hybrids[1].bones),int(hybrids[2].bones),int(hybrids[3].bones),int(hybrids[4].bones),int(hybrids[5].bones)]==[8000,12000,18000,26000,36000,50000],"World Bones recipes use the frozen economy retune")
	var state:=GeneticsState.new();state.restore(migrated.state);state.frontier=1001
	var locked:=state.forge_quote("twin-rex")
	check(not locked.ok and str(locked.reason).contains("Recover DNA from the corresponding Mutant Guardian"),"real migrated profile stays locked with the required Guardian-DNA message")
	state.genetics.dna["twin-rex"]=6;state.creature_wallet.mutation_shards=20;state.creature_wallet.bones=8000
	var quote:=state.forge_quote("twin-rex");var token:=str(quote.token);var old_count:=state.creatures.size();state.creature_wallet.bones+=1
	var stale:=state.forge_hybrid("twin-rex",token)
	check(not stale.ok and state.creatures.size()==old_count and int(state.genetics.dna["twin-rex"])==6 and state.wallet_count("mutation_shards")==20,"stale review rejects atomically without allocating a creature or spending resources")
	state.creature_wallet.bones-=1;quote=state.forge_quote("twin-rex")
	var forged:=state.forge_hybrid("twin-rex",str(quote.token))
	if not forged.ok:print("M24 forge diagnostic: "+str(forged.reason))
	check(forged.ok and int(state.genetics.dna["twin-rex"])==0 and state.wallet_count("mutation_shards")==0 and state.wallet_count("bones")==0,"synthetic DNA forge atomically spends the exact three currencies")
	if not forged.ok:get_tree().quit(1);return
	var creature:Dictionary=forged.get("creature",{})
	check(creature.get("origin","")=="hybrid" and creature.get("species_id","")=="hybrid-twin-rex" and int(creature.get("growth",0))==25 and creature.get("parents",[])==[] and int(creature.get("generation",-1))==0 and int(creature.get("health",0))==220,"forge makes the canonical full-health 25% record with no lineage")
	check(state.owns_hybrid_species("hybrid-twin-rex") and not state.forge_quote("twin-rex").ok,"a hybrid species can be forged only once")
	check(not state.dna_claimed("twin-rex") and GeneticsSave.valid(m24_envelope(state)),"M24 save validates owned hybrid and keeps first-clear ledger separate")
	check(str(state.breeding_plan(str(creature.id),"ember").reason).contains("Hybrids cannot enter ordinary Nursery breeding"),"hybrids are rejected by ordinary Nursery breeding")
	state.mission_lodge.last_clock_ms=1800003600000.0
	check(GeneticsSave.new().write_save(m24_envelope(state)),"M24 synthetic forge fixture and effective clock save for process-restart checks")
	M24Music.set_music_volume(41);M24Music.set_sfx_volume(73);M24Music.set_music_muted(true);M24Music.set_sfx_muted(false)
	if failures.is_empty():print("[Primalbound World] M24 GENETICS PASS: %d checks"%checks)
	get_tree().quit(1 if not failures.is_empty() else 0)

