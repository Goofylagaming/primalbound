# M8 build status

The required checks are 1,595 assertions plus six independent persistence suites.
The source build and the packaged Windows build are tested separately. A workflow
result and its exact BUILD_COMMIT.txt identify the verified release; this document
is a specification, not proof of a future workflow's success.

New behaviour lives in scripts/squad/. Older milestone scenes remain intact.
Shared additions are an enemy factory, a movement-status hook, and explicit audio
teardown. Tests retain all prior scenes and all 200-map navigation checks.

No main/browser-game merge or hosted deployment is part of this prototype release.
