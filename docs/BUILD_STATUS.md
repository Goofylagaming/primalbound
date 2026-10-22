# M11 build verification

Release source is on ai/primalbound-world-m11, isolated from all live web branches.
Run scripts/verify_m11.py before packaging. scripts/package_m11.py creates the
Windows ZIP, licence notices, executable checksum and exact git source archive.
The m11-ci.yml workflow repeats the full suite in the exported Windows executable.

The current new-feature suite has 199 assertions. Retained suites have 1,971;
nine separate-process reload suites cover M3–M11. A green workflow is required
before distributing a build as verified. Individual logs retain warnings.
