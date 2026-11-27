# GitHub and Netlify release procedure
Existing remote: https://github.com/emaf205/naked-personal-tools.git (public at last verification; verify current status). Production branch: `main`. Deploy directory: `site`; no build command (`netlify.toml`).

## Connect safely
This archive is a portable snapshot, not an initialized Git clone. Prefer `git clone https://github.com/emaf205/naked-personal-tools.git` in a separate directory, then compare this workspace against that clone. Inspect `git status`, `git remote -v`, `git log -5 --oneline`, and diffs. Copy only intended changes including `.agents/` and docs; preserve newer remote changes and existing commits. The bundled snapshot may include release ZIPs not yet on GitHub. Never push those or proprietary source to a public repo without confirming the desired visibility and intended content. Do not use `git push --force` or overwrite worktrees.

## Netlify
One-time owner setup: https://app.netlify.com/start → Import existing project → GitHub → select the existing repo; production branch `main`, publish `site`, no build command. Verify Git provider authorization and access settings. Do not create a duplicate site if already linked. Site privacy is separate from repository privacy. After setup, approved pushes to `main` trigger automatic deployment. No tokens in the repo.

## Release gate
1. Run static gate + targeted browser tests and record results. Update cache version and release notes; preserve previous snapshots. No critical failing tests.
2. Review exact diff and ask approval for push/deploy if not already explicitly authorized. Commit scoped changes on branch; follow owner-approved merge process. Verify remote commit/tree.
3. Check actual Netlify deployment and production URL. Open home and modified tools, verify navigation, SW scope, offline reload and cache update (real browser). Report deploy commit, URL, test results and outstanding device tests. A successful Git push is not proof of deployment.
4. If deploy fails, inspect logs; use approved revert or fix; avoid rewriting history.
