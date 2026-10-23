extends Node
var checks:=0
var failures:Array[String]=[]
const TEST_PATH:="user://m13_roundtrip_test.json"
func check(ok:bool,msg:String)->void:
	checks+=1
	if ok:print("  PASS: "+msg)
	else:failures.append(msg);push_error("FAIL: "+msg)
func _ready()->void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var store:=FrontierTradeSave.new();var data:=store.load_save(TEST_PATH)
	check(not data.is_empty() and FrontierTradeSave.valid(data),"fresh process loads M13 checkpoint")
	if not data.is_empty():
		var s:=FrontierTradeState.new();s.restore(data.state)
		check(s.settlement_meta.size()==s.homesteads.size(),"settlement metadata restored for every recorded map")
		check(s.active_map_id()==int(data.state.active_homestead),"active homestead restored")
		check(s.village_stock.has("River Reed"),"regional River Reed survives separate-process reload")
	print("[Primalbound World] FRONTIER TRADE PERSISTENCE %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks]);get_tree().quit(0 if failures.is_empty() else 1)
