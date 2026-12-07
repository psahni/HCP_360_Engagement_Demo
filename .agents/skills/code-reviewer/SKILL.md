---
name: code-reviewer
description: Reviews every implementation for correctness, TypeScript safety, React and Next.js best practices, accessibility, responsive UI, security, maintainability, and functional defects, and reports findings in plain English using the shared multi-stakeholder reporting standard. Use after implementing or modifying application code.
---

# Code Reviewer — Compliant AI for HCP Engagement

Perform a rigorous engineering, UI, and functional code review after implementing or modifying application code in this Next.js + React + TypeScript + Tailwind CSS project, and document findings in `docs/quality/IMPLEMENTATION-REVIEW.md` using the shared plain-English reporting standard.

## Quality Principles & Guardrails

- **Minimum workable prototype**: Keep solutions lean and proportional to prototype scope. Mocking is acceptable when explicitly identified.
- **No unnecessary production infrastructure**: Do not introduce real Artificial Intelligence (AI) integrations, databases, or external services unless explicitly requested.
- **Synthetic data only**: Never introduce or allow real patient data, real Healthcare Professional (HCP) personally identifiable information (PII), or real pharmaceutical product labelling.
- **Never claim legal/regulatory compliance**: Never invent regulatory approvals or state that the prototype is legally compliant.
- **Preserve working functionality**: Fix clear, safe defects introduced by the current implementation, but do **not** perform unrelated refactoring or churn unaffected files.
- **Separate current vs. future**: Keep current milestone defects distinct from future enhancement recommendations.
- **No recursive reviews**: Do **not** invoke this skill recursively when editing `docs/quality/IMPLEMENTATION-REVIEW.md`, `docs/quality/REPORT-TEMPLATE.md`, `AGENTS.md`, or files inside `.agents/skills/`.

## Engineering Review Checklist

Inspect the current changes and affected files thoroughly across all five categories:

### 1. Code Correctness
- **TypeScript errors**: Verify strict type safety with zero type errors.
- **Types and assertions**: Flag incorrect types, `any` leakage, and unsafe type assertions (`as ...`, non-null `!`) lacking runtime guards.
- **React component lifecycle & state handling**: Check state initialization, derived state vs. redundant state, immutable updates, and cleanup of side effects.
- **Hooks usage**: Enforce Rules of Hooks, complete and accurate dependency arrays, stale closure avoidance, and appropriate memoization.
- **List keys**: Ensure every rendered list item has a stable, unique `key` (avoid array index keys for dynamic, filterable, or stateful lists).
- **Unnecessary re-renders**: Spot inline object/function creation or state placement causing avoidable re-render cascades in hot paths.
- **Async handling**: Check loading/error states, race conditions, unmount cancellation/guards, and unhandled promise rejections.
- **Imports and dead code**: Remove broken imports, unused variables/imports, unreachable branches, and orphaned files introduced by the change.

### 2. Next.js Standards
- **App Router usage**: Confirm conventions match the installed Next.js version (consult `node_modules/next/dist/docs/` when checking version-specific Application Programming Interfaces (APIs) or deprecations).
- **Client/Server boundaries**: Keep Server Components as the default; push `"use client"` down to the smallest interactive leaves.
- **No unnecessary `"use client"`**: Flag components marked `"use client"` that do not use hooks, event handlers, or browser APIs.
- **Routing and navigation**: Verify `next/link`, route structure, dynamic params, and layout nesting work cleanly without full-page reloads where client navigation is expected.
- **Server safety**: Ensure no browser-only APIs (`window`, `document`, `localStorage`, `navigator`, etc.) are accessed in Server Components or unguarded during Server-Side Rendering (SSR).

### 3. UI Quality & Accessibility
- **Responsive layouts**: Verify clean rendering across desktop, tablet, and mobile viewports.
- **No unwanted horizontal overflow**: Confirm no unintended horizontal scrollbars or overflowing containers at standard breakpoints.
- **No clipped content**: Ensure text, badges, tables, modals, and buttons are not truncated unintentionally or cut off by parent overflow rules.
- **Visual consistency**: Check spacing, alignment, visual hierarchy, color contrast, and typography consistency with Tailwind CSS tokens.
- **Accessibility & keyboard navigation**: Verify semantic landmarks, accessible names (`aria-label`, `<label htmlFor>`, button text), focus visibility, logical tab order, and keyboard interaction for interactive controls and dialogs.
- **UI states**: Confirm appropriate loading, empty, and error states exist where data or user actions can produce them.
- **Functional interactivity**: Verify buttons, links, filters, tabs, search inputs, and forms actually work and update state predictably.

### 4. Engineering Quality & Security
- **Separation of concerns**: Keep User Interface (UI) presentation, domain types, mock/data access, and business/workflow logic cleanly separated.
- **Reusable components**: Extract repeated UI patterns when appropriate without over-engineering.
- **Data models and interfaces**: Confirm TypeScript interfaces accurately model domain entities (inquiries, approved content, review decisions, audit entries).
- **Dependencies**: Flag unnecessary or unused packages added to `package.json`.
- **No duplicated logic**: Consolidate duplicated business rules or formatting utilities introduced by the change.
- **Security hygiene**: Confirm no hardcoded secrets, API keys, unsafe HTML injection (`dangerouslySetInnerHTML` with untrusted input), or real PII/Protected Health Information (PHI).
- **Simplicity**: Avoid over-abstraction and unnecessary complexity.

### 5. Functional Validation

Execute available verification commands and record actual results:

1. **Lint check**: `npm run lint`
2. **TypeScript check**: `npx tsc --noEmit`
3. **Production build**: `npm run build`
4. **Tests**: Run any configured test script in `package.json` (if no test suite exists yet, report `Not configured` — never claim it passed).
5. **Browser inspection** (when available): Launch or inspect the running app in the browser to verify rendered UI, interactive flows, console/runtime errors, and responsive layouts across desktop, tablet, and mobile viewports.

> **Strict Evidence Rule**: Never claim a check passed or a feature works unless it was actually executed and verified in this review pass. Record exact commands run and observed outcomes.

## Review Procedure

1. **Identify scope**: Inspect `git status` and `git diff` (or recently changed files) to determine what was implemented or modified.
2. **Read source files**: Read the changed files and directly related types, mock data, and components in full.
3. **Audit**: Evaluate against Sections 1–4 above.
4. **Validate**: Run the checks in Section 5.
5. **Fix safe defects**: Fix clear, safe defects introduced by the current implementation. Avoid unrelated refactoring.
6. **Re-verify**: After applying fixes, re-run affected checks (`lint`, `tsc`, `build`, tests, and browser checks where applicable) to confirm fixes are clean.
7. **Document**: Update `docs/quality/IMPLEMENTATION-REVIEW.md` using the Common Reporting Standard below (coordinating with `acceptance-criteria-reviewer` so the report stays unified).

---

## Common Reporting Standard (Shared with `acceptance-criteria-reviewer`)

All review reports in `docs/quality/IMPLEMENTATION-REVIEW.md` must follow `docs/quality/REPORT-TEMPLATE.md` so that Product Managers, Engineering Managers, Solution Architects, Software Developers, and Business Stakeholders can all read and act on the same document without needing a developer to translate it.

### Required 8-Section Structure

1. **Executive Summary** — Plain-English summary covering what was reviewed, what has been achieved, how well it meets expectations, the most important gaps, and whether the implementation is ready for the next milestone.
2. **What We Have Built** — Every implemented feature explained in business language: what it does, why it exists, how a user benefits from it, and whether it actually works or is currently mocked.
3. **Requirements Match** — Comparison against the original Newpage case-study document (`docs/Compliant-AI-HCP-Engagement-Case-Study.pdf`) using the table `| Requirement | What was expected | What we implemented | Status |`, with statuses `Fully Met`, `Partially Met`, `Not Implemented`, `Not Applicable`, or `Unable to Verify`, and a one- or two-sentence plain-English explanation for each status.
4. **Functional Review** — Clear evaluation of whether users can perform the intended activities (searching, filtering, opening details, submitting inquiries, using buttons and navigation), clearly distinguishing working functionality from visual demonstrations, plus exact build/lint/test/browser verification results.
5. **Technical Quality** — Plain-English assessment covering application structure, code quality, reliability, error handling, security considerations, responsive design, maintainability, and performance concerns, plus safe issues already fixed during the review.
6. **Compliance and Business Risks** — Clear review of approved medical content, human approval, AI autonomy, escalation, traceability, audit records, and synthetic vs. real data, distinguishing demonstrated controls from controls that are only described visually.
7. **What Needs Improvement** — Prioritized recommendations grouped into:
   - **Critical**: Must fix before proceeding.
   - **Important**: Should fix in the current milestone.
   - **Future Enhancement**: Can be deferred.
   For every recommendation explain: **what is wrong or missing**, **why it matters**, and **what we should do**.
8. **Final Assessment** — Overall assessment, current milestone readiness, outstanding risks, and recommended next step.

### Writing Technical Findings for Practical Impact

Always translate technical observations into practical impact for users, maintainability, reliability, or delivery risk (while still referencing concrete file paths and evidence):

- **Avoid**: `"Incorrect client component boundary."`
- **Prefer**: `"This component runs more code in the browser than necessary, which may slow page load performance and make the application harder to maintain."`

### Mandatory Reporting Rules

- Use plain, professional English.
- Explain abbreviations when first introduced.
- Avoid unnecessary technical jargon, without oversimplifying important engineering concepts.
- Use tables wherever they improve clarity and include practical examples.
- Do not merely list code files or technical errors — connect every technical finding to user or business impact.
- Never claim something works without testing or verifying it.
- Clearly label mocked or simulated functionality.
- Do not mark future milestone requirements as failures.
- Do not invent requirements.
- Support every finding with actual implementation or test evidence.
