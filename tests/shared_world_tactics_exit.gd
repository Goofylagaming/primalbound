extends Node
## Independent finalizer: no game-class types/preloads or strong fixture references.
## The tactical coroutine must return before its resources can be judged released.
var completed_checks: int = 0
var problems: Array[String] = []
var watched: Dictionary = {}

func begin(count: int, prior_failures: Array[String], references: Dictionary) -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	completed_checks = count
	problems.assign(prior_failures)
	watched = references.duplicate()
	call_deferred("_finish_after_unwind")

func _finish_after_unwind() -> void:
	for _frame in range(12):
		await get_tree().process_frame
	var retained: Array[String] = []
	for label in watched:
		completed_checks += 1
		var reference := watched[label] as WeakRef
		if reference == null or reference.get_ref() != null:
			retained.append(str(label))
			problems.append("Tactical fixture retained " + str(label))
			push_error("FAIL: SC06 tactical teardown retained " + str(label))
	watched.clear()
	print("SC06_TEARDOWN " + JSON.stringify({"remaining_fixture_objects": retained}))
	print("SC06_TACTICS PASS: %d checks" % completed_checks if problems.is_empty() else "FAIL: SC06_TACTICS / %d failures" % problems.size())
	get_tree().quit(0 if problems.is_empty() else 1)
