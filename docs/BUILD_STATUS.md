# M2 build and verification

The M2 pipeline on ai/primalbound-world-m2 imports the project with pinned
Godot 4.7.2, runs the full adventure regression, runs a separate-process save
reload test, exports Windows x86-64, and runs both tests in that exported EXE
on a native Windows runner. It also publishes a source archive and test logs.
A passing workflow, not this document alone, establishes a verified build.

The pre-commit Linux source test completed 81 assertions. Graphical startup and
two representative views were rendered and inspected using the OpenGL
compatibility renderer with software graphics. Those checks do not certify
all Windows graphics drivers, resolutions or interactive play experiences.

The browser game, Render services, account database, live economy and player
saves are outside the prototype's scope. Local saves are intentionally editable
and cannot be trusted as multiplayer progress.
