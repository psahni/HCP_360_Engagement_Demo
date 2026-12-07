<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Permanent Quality Assurance Policy (Always-On)

**Project**: Compliant AI for HCP Engagement (Next.js + React + TypeScript + Tailwind CSS)

### Mandatory Post-Implementation Review

**AFTER EVERY APPLICATION IMPLEMENTATION TASK** (every feature implementation, UI modification, bug fix, or refactoring task):

1. Invoke the `code-reviewer` skill (`.agents/skills/code-reviewer/SKILL.md`).
2. Invoke the `acceptance-criteria-reviewer` skill (`.agents/skills/acceptance-criteria-reviewer/SKILL.md`).
3. Fix safe, relevant defects introduced by the current implementation (without making unrelated refactoring changes).
4. Re-run the necessary verification checks (`npm run lint`, `npx tsc --noEmit`, `npm run build`, existing tests, and browser inspection where applicable).
5. Create or update `docs/quality/IMPLEMENTATION-REVIEW.md` with evidence-backed findings and matrix results.
6. Report any unresolved issues, compliance gaps, or blocked checks before declaring the task complete.

### Recursion Guard

Do **not** run `code-reviewer` or `acceptance-criteria-reviewer` recursively when editing `docs/quality/IMPLEMENTATION-REVIEW.md`, `AGENTS.md`, or the skill files themselves under `.agents/skills/`.

### Prototype & Compliance Guardrails

- Treat this as a minimum workable prototype; mocking is acceptable when explicitly identified.
- Do not build unnecessary production infrastructure or add real AI integrations unless requested.
- Use synthetic data only — never include real patient data, real HCP information, or real pharmaceutical product labelling.
- Never invent regulatory approvals or claim legal compliance.
- Never claim a check or acceptance criterion passed without actually executing it or verifying concrete implementation evidence.
- Preserve working functionality, avoid unnecessary changes, and separate current implementation findings from future recommendations.

