# Shared UI components (assigned to Grace, platform)

shadcn/ui components live here. Add one from your own machine with:

```bash
pnpm dlx shadcn@latest add button
```

Rules:

- Only Grace, who is assigned to the platform, merges changes to this folder (enforced by CODEOWNERS).
- Need a variant? Build it inside your own feature folder first, then open a
  "Shared component request" issue to have it promoted here.
- Every component follows DESIGN.md tokens. Never hardcode colors.
