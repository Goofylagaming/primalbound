# Superseded parallel retry — do not deploy this branch

The deployment branch advanced while this retry was being prepared. The authoritative release is `131bca27b8299073c30c86694cea2787adaaa7cc` on `ai/primalbound-independent-web`, verified live on both Render services and the Hollow Valley gateway. Its validation and deployed-asset checks passed in workflow run `39575550705`.

This feature branch is retained only for review. It must NOT be merged over the deployed release: its alternate `skills` state and five-recipe workshop differ from the production release's `campSkills` state and eight-recipe workshop. Blindly merging would risk losing new skill/order progress or changing tonic rules.

Continue future development from the latest `ai/primalbound-independent-web` head. Preserve production's save keys, recipe IDs, active orders and tonic cooldown behavior. Port any useful tests or improvements deliberately with migration tests rather than replacing the implementation.

No production branch, player saves, credentials, database settings or Render service configuration were changed by this reconciliation. The local screenshots and 159-test result from the parallel retry are not the production validation report. Production documentation is `docs/SKILLS_WORKSHOP_UPDATE.md`.
