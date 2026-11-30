# How we work in this repository

Four people build this prototype at the same time. The steps below let everyone
work in parallel without overwriting each other's changes. Please follow them
for every piece of work, even small ones.

## One-time setup

1. Accept the GitHub invitation to the repository.
2. Install three tools:
   - [Git](https://git-scm.com), which tracks changes to the code and sends
     them to GitHub.
   - [Node.js](https://nodejs.org), version 22 or later. Node runs JavaScript
     on your computer instead of in a browser. The app's development server,
     tests and checks all run on it. Choose the "LTS" download.
   - pnpm, which downloads the code libraries the app depends on, such as React,
     and keeps everyone on exactly the same versions. Once Node is installed,
     install pnpm by running `npm install -g pnpm`.

   To confirm everything is installed, run `git --version`, `node --version`
   (it should print `v22` or higher) and `pnpm --version`.

3. Sign in to GitHub from your computer. The repository is private, so Git
   cannot copy it until you do. Install the [GitHub CLI](https://cli.github.com)
   and run `gh auth login`, then follow the prompts and choose HTTPS.
4. Tell Git your name and the email address on your GitHub account, so your
   commits are linked to you:
   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```
5. Copy the repository to your computer, install its dependencies and start the
   app at http://localhost:5173:
   ```bash
   git clone https://github.com/gpetrov2024/home-pd-engine-prototype.git
   cd home-pd-engine-prototype
   pnpm install
   pnpm dev
   ```
6. If VS Code asks whether to install the recommended extensions, accept. They
   format your code, show lint errors as you type and suggest Tailwind class
   names.
7. Optional: to run the end-to-end and accessibility tests on your computer
   with `pnpm e2e`, first install the test browser once:
   ```bash
   pnpm exec playwright install chromium
   ```
   These tests also run automatically on every pull request, so you can skip
   this step.

## Steps for every piece of work

1. Start from the latest version of `main`, the shared branch that everyone's
   finished work is merged into.
   ```bash
   git checkout main
   git pull
   ```
2. Create your own branch for the work. A branch is a separate copy of the code
   where you can make changes without affecting anyone else. Name it
   `<your-name>/<short-description>`, for example `theo/risk-list`.
   ```bash
   git checkout -b theo/risk-list
   ```
3. Edit only the files in the folders you are assigned to. The table in the
   [README](README.md#who-is-assigned-to-which-part-of-the-code) lists who is
   assigned to which folders.
4. Save your progress in small commits as you go. Each commit should describe
   one change in a sentence that someone else would understand.
   ```bash
   git add -A
   git commit -m "Risk list: ranked rows with top reasons"
   ```
5. Bring in other people's merged work every morning/every time you start working again. This keeps your branch
   close to `main`, which makes conflicts smaller and less likely.
   ```bash
   git fetch origin
   git rebase origin/main
   ```
6. Run the full check before you push. It must pass before your work can be
   merged.
   ```bash
   pnpm check
   ```
7. Push your branch to GitHub and open a pull request. A pull request asks for
   your branch to be reviewed and merged into `main`.
   ```bash
   git push -u origin theo/risk-list
   ```
   Open the pull request on GitHub and fill in the template. If you would like
   others to see your progress before you finish, open it as a draft.
8. Wait for the review. Vercel adds a preview link to the pull request so the
   change can be tested in a browser, and the automated checks must pass. Grace
   (or the person assigned to the folder) reviews the pull request. Once it is approved, it is
   squash-merged, which combines all of its commits into one. After that, delete
   your branch.

Try to finish each branch within one or two days. Branches that stay open for a
long time collect more conflicts with other people's work.

## Rules that prevent merge conflicts

| Instead of doing this                                                            | Do this                                                                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Editing a file in another person's folder                                        | Ask that person to make the change, or open an issue describing it.                                                                   |
| Adding a package with `pnpm add`                                                 | Open a "Shared change request" issue. Only Grace changes `package.json` and the lockfile.                                             |
| Editing `src/contracts`, `src/ui`, `src/app`, `src/index.css` or any config file | Open a "Shared change request" issue, and Grace will make the change.                                                                 |
| Adding your screen to a shared navigation or route list                          | No shared list exists. Add a `manifest.ts` file and a route file inside your own area, and the app picks them up automatically.       |
| Importing internal files from another person's area                              | Use the shared types in `src/contracts` and the events in `src/engine/events.ts`.                                                     |
| Changing colors, fonts or spacing inside your own feature                        | Use the theme tokens. To propose a new color or style, open a "Design change" issue so that DESIGN.md can be updated before the code. |
| Editing `src/routeTree.gen.ts`                                                   | Leave it alone. The file is generated automatically and is not stored in git.                                                         |

## If you run into a merge conflict

A merge conflict happens when your branch and `main` both changed the same
lines of a file, and Git cannot decide which version to keep.

1. Stay calm, and do not force-push to `main`. The branch is protected, so a
   force-push will be rejected anyway.
2. Run `git status` to see which files have conflicts.
3. If a conflicted file is in a folder you are assigned to, open it, keep the correct
   combination of your changes and the incoming changes, and then run
   `git add <file>` followed by `git rebase --continue`.
4. If a conflicted file is in someone else's folder, stop and message that
   person. A conflict there usually means you edited a file in a folder you are not assigned to.

## Using an AI coding agent such as Claude Code

The rules for AI coding agents, such as Claude Code, live in `AGENTS.md`. Codex,
Cursor and GitHub Copilot read it directly. Claude Code reads `CLAUDE.md`, which
imports `AGENTS.md`, so every tool follows the same rules. To change a rule,
edit `AGENTS.md` only. When you start a session, tell the agent which module you
are working on and which PRD requirement the module delivers. Read through
everything it writes before you commit, and run `pnpm check` yourself.

## Design process

Before anyone builds screens, the team agrees on how the app should look. Each
person designs one hero screen in Figma for the area they are assigned to,
which is a single, fully designed example screen that sets the visual style.
Once the hero screens are agreed, Grace records the colors, typography and
design rules in DESIGN.md. Everyone then builds their screens in code from
DESIGN.md. All screens other than the hero screens, and all loading, empty and
error states, are designed directly in code and not in Figma.

[PRODUCT.md](PRODUCT.md) describes who the product is for and how it speaks to
each audience, while DESIGN.md describes how it looks. Read both before you
design or write the text for a screen. The voice sections in PRODUCT.md are
written by the person assigned to each audience: Dylan for patients, Theo for
clinic staff, and Davin for the Vantive console and the presenter view.

Every screen must work on any screen size, from a small phone (320px wide) to a
large desktop monitor, because patients, nurses, Vantive staff and presenters
may open the prototype on any device. Each hero screen is designed first at the
width its users are most likely to have, listed in the table below. In code,
the layout then adjusts to every other width by stacking, wrapping or
collapsing content, so that nothing is cut off and the page never scrolls
sideways.

The [Figma file](https://www.figma.com/design/y61sNYMM0WAb0iykPYqgVG/ACG-x-MSFT-x-Vantive-Prototype)
has three pages: Hero screens, Tokens, and Explorations.

1. As a team, review Vantive's public brand, including its website and app
   store screenshots, and collect its colors, typeface and tone of voice on the
   Explorations page. The tone notes help Dylan, Theo and Davin write the voice
   for their audience in PRODUCT.md.
2. Set the starting color palette by editing the values of the "Theme tokens"
   variables on the Tokens page. Do not rename the variables, because their
   names match the color names used in the code (for example, `color/primary`
   in Figma is `--primary` in the code).
3. Design your hero screen inside your frame on the Hero screens page. Base it
   on the matching wireframe on the Miro board, use only the demo personas in
   `docs/personas.md`, and apply the Theme tokens variables for every color
   instead of typing in color values by hand. If part of the layout would
   change a lot on a smaller or larger screen, such as a wide table, add a short
   note beside the frame describing how it should adjust.

   | Assigned to | Hero screen                                      | Designed first at |
   | ----------- | ------------------------------------------------ | ----------------- |
   | Grace       | Sign-in ("I am a..." and then a demo account)    | 390px (phone)     |
   | Dylan       | Patient home (MyPD)                              | 390px (phone)     |
   | Theo        | Clinic risk list                                 | 1440px (desktop)  |
   | Davin       | Vantive console showing an incoming travel order | 1440px (desktop)  |
   | Davin       | Under the hood (optional)                        | 1440px (desktop)  |

4. Write the text on your screen in the voice for your audience described in
   PRODUCT.md. On every screen, keep the "Demo environment" banner, label every
   Microsoft or Vantive integration as simulated.
5. Review all of the hero screens together and adjust them until they look like
   one product. Once everyone agrees, the designs are final and are not changed
   further in Figma.
6. Grace copies the final colors, typography and design rules into DESIGN.md
   and `src/index.css`, so that the code and Claude Code can use them.
7. Build your hero screen in code first, then the rest of your screens, using
   the theme tokens and the shared components in `src/ui`.
8. If you want to change the design after this point, open a "Design change"
   issue on GitHub. Grace will update DESIGN.md and the code.

## Checklist before a screen is considered done

- [ ] The screen follows DESIGN.md and matches its Figma hero screen, if it has
      one. It uses theme tokens and contains no hardcoded colors or fonts.
- [ ] The text on the screen follows the voice for its audience in PRODUCT.md
      and the honesty rules listed there.
- [ ] Every state is designed, including loading, empty, error, normal and edge
      cases.
- [ ] Data comes from the mock APIs (MSW) and uses the types in `src/contracts`.
- [ ] The module's manifest lists the correct roles, phase and PRD requirement
      IDs, and `docs/trace.md` has been updated.
- [ ] The screen fits every screen width from 320px to a large desktop without
      scrolling sideways or cutting off content. You can check this with the
      device toolbar in your browser's developer tools.
- [ ] Every button, link and other control is at least 44px tall, so that it
      can be tapped easily on a touch screen.
- [ ] The screen can be used with a keyboard alone, every input has a label, and
      risk is always shown with text as well as color.
- [ ] `pnpm check` passes, and the preview link on the pull request works.
