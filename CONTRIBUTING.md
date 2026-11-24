# How we work in this repo

The goal: four people building at the same time without ever overwriting each
other. Follow these steps every time.

## One-time setup

1. Accept the GitHub invite to the repo.
2. Install [Node 22+](https://nodejs.org), [Git](https://git-scm.com) and pnpm (`npm install -g pnpm`).
3. Clone and install:
   ```bash
   git clone https://github.com/gpetrov2024/<repo-name>.git
   cd <repo-name>
   pnpm install
   pnpm dev
   ```
4. Install the recommended editor extensions if VS Code prompts you.

## Every piece of work

1. **Start from a fresh main.**
   ```bash
   git checkout main
   git pull
   ```
2. **Make a branch** named `<your-name>/<what>`, e.g. `theo/risk-list`.
   ```bash
   git checkout -b theo/risk-list
   ```
3. **Work only inside your own folders** (see the ownership table in the README).
4. **Commit small and often.**
   ```bash
   git add -A
   git commit -m "Risk list: ranked rows with top reasons"
   ```
5. **Stay up to date every morning** so your branch never drifts far from main:
   ```bash
   git fetch origin
   git rebase origin/main
   ```
6. **Check before pushing.**
   ```bash
   pnpm check
   ```
7. **Push and open a pull request.**
   ```bash
   git push -u origin theo/risk-list
   ```
   Open the PR on GitHub. Fill in the template. Open it as a **draft** early if
   you want others to see what you're doing.
8. **Review and merge.** Vercel posts a preview link on the PR. CI must pass.
   Grace (or the folder's owner) reviews, then it is **squash-merged**. Delete
   the branch afterwards.

Keep branches short: one to two days. Big branches are what cause conflicts.

## The rules that prevent merge conflicts

| Don't                                                                      | Do instead                                                                                           |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Edit another owner's folder                                                | Ask them, or open an issue                                                                           |
| Add a package (`pnpm add`)                                                 | Open a "Shared change request" issue. Only Grace changes `package.json` and the lockfile.            |
| Edit `src/contracts`, `src/ui`, `src/app`, `src/index.css` or config files | Open a "Shared change request" issue                                                                 |
| Add your screen to a shared nav or routes list                             | There isn't one. Add a `manifest.ts` and a route file in your own area.                              |
| Import another area's internal files                                       | Use `src/contracts` types and `src/engine/events.ts` events                                          |
| Change colors, fonts or spacing in your feature                            | Use the theme tokens. Propose changes through a "Design change" issue so DESIGN.md is updated first. |
| Edit `src/routeTree.gen.ts`                                                | It's generated and git-ignored. Ignore it.                                                           |

## If you do hit a merge conflict

1. Don't panic, and don't force-push to main (it's protected anyway).
2. Run `git status` to see the conflicted files.
3. If the file is in your folder, keep your version and the incoming changes as needed, then `git add` it and `git rebase --continue`.
4. If it's in someone else's folder, stop and message them. You probably edited a file you don't own.

## Using Claude Code

Claude Code reads `CLAUDE.md` automatically. Start each session by telling it
which module you're working on and which PRD requirement it delivers. Review
everything it writes before committing, and run `pnpm check`.

## Definition of done for a screen

- [ ] Matches the Figma hero screen and DESIGN.md (no hardcoded colors or fonts)
- [ ] Every state designed: loading, empty, error, normal and edge cases
- [ ] Data comes from mock APIs (MSW) using types from `src/contracts`
- [ ] Manifest has the right roles, phase and PRD requirement IDs, and `docs/trace.md` is updated
- [ ] Keyboard usable, labels on inputs, risk shown with text as well as color
- [ ] `pnpm check` passes, and the PR preview link works
