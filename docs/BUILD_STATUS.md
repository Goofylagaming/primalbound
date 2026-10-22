# M7 build verification scope

Godot 4.7.2 is pinned with the same verified toolchain hashes used in M6.
New equipment suite: 157 assertions. Retained suites: 81 adventure, 42 presentation,
141 frontier, 68 sanctuary, 898 expedition and 70 expedition-travel assertions.
Total: 1,457. Five separate-process persistence modes are also required.

Verification fails on nonzero exit, timeout, SCRIPT ERROR, ERROR or FAIL, and requires
an explicit completion marker. Windows packaging requires all source log files.
A separate Windows runner verifies the packaged checksum and executes every mode.
Check actual CI results; these files describe required checks, not future run outcomes.

Graphical captures are rendered by Godot on Linux. A human should still inspect
Windows performance, sound output and clipping. AudioStreamWAV/playback cleanup
warnings may occur at accelerated headless shutdown; no error check hides them.

Safety: isolated M7 branch; explicit M7 checkpoint path; M6 migration validates first,
writes a durable M7 checkpoint before applying it, and never mutates the M6 data.
Source imports use existing licensed KayKit/Quaternius assets; new gear is original
procedural mesh geometry. No new paid service, asset purchase or live deployment.
