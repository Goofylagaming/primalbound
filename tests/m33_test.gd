extends Node

var checks:=0
var failures:Array[String]=[]

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func _ready()->void:
	var species_roles:Array[String]=[]
	for id in FieldGuideCatalog.ORDER:
		var profile:Dictionary=CreatureVisualCatalog.profile_for_species(id)
		check(not profile.is_empty() and str(profile.get("species_id",id))==id,"Field Guide species %s has a stable visual registry profile"%id)
		check(not str(profile.get("visual_role","" )).is_empty() and not str(profile.get("fallback_family","" )).is_empty(),"species %s has a distinct registered role and fallback family"%id)
		var collision:Dictionary=CreatureVisualCatalog.visual_profile(id).get("collision_profile",{})
		check(float(collision.get("radius",0.0))>0.0 and float(collision.get("height",0.0))>0.0,"species %s has safe collision dimensions"%id)
		var role:=str(profile.get("visual_role",""))
		check(role not in species_roles,"species %s has its own model role"%id)
		species_roles.append(role)
		var visual:=ActorVisual.new();visual.configure(role)
		check(is_instance_valid(visual.model) and not visual.meshes.is_empty(),"species %s builds a visible three-dimensional model"%id)
		visual.free()
	var hybrid_roles:Array[String]=[]
	for id in CreatureVisualCatalog.hybrid_ids():
		var profile:=CreatureVisualCatalog.profile_for_species(id)
		var role:=str(profile.get("visual_role",""));check(not role.is_empty() and role not in hybrid_roles,"hybrid %s has a unique model role"%id);hybrid_roles.append(role)
		var visual:=ActorVisual.new();visual.configure(role)
		check(is_instance_valid(visual.model) and not visual.meshes.is_empty(),"hybrid %s builds its registered visual"%id);visual.free()
	var mutant_roles:Array[String]=[]
	for id in MutantCatalog.BOSS_IDS:
		var profile:=CreatureVisualCatalog.profile_for_mutant(str(id))
		var role:=str(profile.get("visual_role",""));check(not role.is_empty() and role not in mutant_roles,"Mutant Guardian %s has its own model role"%id);mutant_roles.append(role)
		var visual:=ActorVisual.new();visual.configure(role)
		check(is_instance_valid(visual.model) and not visual.meshes.is_empty(),"Mutant Guardian %s builds its registered visual"%id);visual.free()
	check(species_roles.size()==FieldGuideCatalog.ORDER.size() and hybrid_roles.size()==6 and mutant_roles.size()==6,"21 species, six hybrids and six Mutant Guardians have complete separate visual registries")
	var deino:Dictionary=CreatureVisualCatalog.profile_for_species("deinosuchus")
	var trike:Dictionary=CreatureVisualCatalog.profile_for_species("triceratops")
	check(str(deino.get("fallback_family",""))=="crocodilian" and str(trike.get("fallback_family",""))=="ceratopsian","Deinosuchus and Triceratops retain crocodilian and ceratopsian silhouettes")
	var sample_id:=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0")
	check(not sample_id.is_empty() and sample_id==M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0"),"dig sites map to a deterministic stable Field Guide ID")
	check(sample_id!=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_1"),"separate dig nodes can record different palaeontology specimens")
	var state:=M33State.new();var bones_before:=state.wallet_count("bones")
	for _index in 3:check(bool(state.record_fossil_sample("fossil-quarry-0","1","m28_fossil_quarry_0").get("ok",false)),"successful Fossil Excavation adds one sample to the persistent collection")
	var quote:=state.fossil_research_quote(sample_id,1)
	check(bool(quote.get("ok",false)) and int(quote.get("cost",0))==2,"three samples unlock a two-duplicate research review and retain one display specimen")
	var stale_token:=str(quote.get("token",""))
	state.record_fossil_sample("fossil-quarry-0","1","m28_fossil_quarry_0")
	var stale_result:=state.research_fossil_species(sample_id,stale_token,1)
	check(not bool(stale_result.get("ok",false)) and not state.researched(sample_id) and state.specimen_count(sample_id)==4,"stale research review cannot spend a changed specimen collection")
	quote=state.fossil_research_quote(sample_id,1)
	var research:=state.research_fossil_species(sample_id,str(quote.get("token","")),1)
	check(bool(research.get("ok",false)) and state.researched(sample_id) and state.specimen_count(sample_id)==2,"archive study consumes exactly two duplicates and leaves physical display stock")
	check(state.wallet_count("bones")==bones_before and state.trophy_count()==0,"palaeontology research spends no Bones or combat power and awards no premature trophy")
	var invalid_meta:=state.snapshot();invalid_meta.m33_meta.specimens["unknown-dinosaur"]=1
	check(not M33State.valid_m33_meta(invalid_meta.m33_meta),"unknown species IDs are rejected by M33 save validation")
	var source_state:=M32State.new();var source:Dictionary={"version":M32Save.M32_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49.0,0.2,45.0],"state":source_state.snapshot()}
	var source_before:=JSON.stringify(source)
	var migrated:=M33Save.migrate_m32(source)
	check(M32Save.valid(source) and M33Save.valid(migrated) and int(migrated.version)==M33Save.M33_VERSION,"valid M32 state migrates to independent M33 schema 330")
	check(JSON.stringify(source)==source_before and not source.state.has("m33_meta"),"M33 migration does not edit the source M32 save")
	var invalid:=migrated.duplicate(true);invalid.state.m33_meta.edition=2
	check(not M33Save.valid(invalid),"unsupported M33 collection editions fail closed")
	var summary:=state.collection_summary()
	check(int(summary.species)==1 and int(summary.researched)==1 and int(summary.sites)==1 and M33Catalog.trophy_count(21)==4,"collection progress and four completion trophies are deterministic and derived")
	print("[Primalbound World] M33 CORE PASS: %d checks / registry models, safe profiles, fossil collection, research ledger and migration"%checks if failures.is_empty() else "FAIL: M33 core / %d failures"%failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
