---
name: naked-release
description: "Prepare and verify a release to the existing GitHub repository and connected Netlify deployment, with explicit authorization."
---
# naked-release

1. Read `docs/RELEASE.md`. Check exact git status, branch, remote, repository visibility and existing Netlify connection. Reconcile portable snapshot with cloned upstream, no force push.
2. Run quality gate, update release note and SW version if needed. Inspect scoped diff and release artifacts. Do not expose secrets, private files or unapproved public source.
3. If owner has authorized push/deploy and quality is acceptable, commit scoped work and use existing branch/merge policy; verify remote commit. Otherwise present exact pending action for approval.
4. Netlify auto-deploy requires an existing Git integration. If absent give one-time setup instructions, do not claim created/connected. Verify actual live URL, deployment commit and smoke/offline tests. Report failures or pending work explicitly; do not claim background work.
