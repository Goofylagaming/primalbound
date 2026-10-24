extends Node
var failures:Array[String]=[]
var checks:=0
func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)
func _ready()->void:
	var data:=GeneticsSave.new().load_save();check(GeneticsSave.valid(data),"fresh process validates schema 240 save")
	var state:=GeneticsState.new();state.restore(data.state)
	check(state.owns_hybrid_species("hybrid-twin-rex") and state.owned_creature_ids().any(func(id):return str(state.creature(str(id)).species_id)=="hybrid-twin-rex"),"forged hybrid identity and ownership survive process restart")
	check(state.dna_count("twin-rex")==0 and not state.dna_claimed("twin-rex"),"DNA spend and empty first-clear ledger survive process restart")
	check(state.creature_wallet.bones==0 and state.wallet_count("mutation_shards")==0,"atomic forge currencies remain spent after reload")
	check(M24Music.music_volume==41 and M24Music.sfx_volume==73 and M24Music.music_muted and not M24Music.sfx_muted,"separate music and SFX preferences persist across processes")
	if failures.is_empty():print("[Primalbound World] M24 PERSISTENCE PASS: separate process restored hybrid, DNA ledger, currency and audio preferences")
	get_tree().quit(1 if not failures.is_empty() else 0)

