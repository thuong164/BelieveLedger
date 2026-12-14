---
trigger: always_on
description: "Agentic AI Governance, Git Standards, and Repository Integrity Rules. Mandatory protocol for 99% Agentic AI software projects."
---

# Agentic AI Governance & Git Engineering Protocol

> Purpose: Safeguard the SoTinAI / BelieveLedger codebase against common failure modes of Agentic AI development: commit sprawl, hallucinated dependencies, dual source of truth, and memory evaporation across sessions.

---

## 1. Atomic Incremental Commits Protocol

1. **Never Commit Everything in One Monolithic Blast**:
   - Committing dozens of files across frontend, backend, and documentation in a single commit destroys auditability and bisect capability.
   - Separate changes into atomic logical units:
     - Component/UI changes: `feat(components): ...` or `refactor(pages): ...`
     - Backend modules/services: `feat(backend): ...` or `fix(accounting): ...`
     - Database migrations / seed: `feat(db): ...`
     - Tooling / CI / Hooks: `chore(hooks): ...`
2. **Conventional Commits Standard**:
   - Every commit message must follow: `<type>(<scope>): <subject>`
   - `type` must be one of: `{feat, fix, security, refactor, chore, docs, test, perf, build, ci}`
   - `subject` must be concise, descriptive, lowercase imperative, and explain the exact change.
   - Banned subjects: "fix code", "update", "update files", "fix bug", "changes".
3. **Zero Hype / AI Buzzwords in Commits**:
   - Never use words like: "robust", "seamless", "game-changer", "comprehensive", "delve", "leverage".
   - State what changed and why, referencing file paths or issue contexts.

---

## 2. Single Source of Truth (SSOT) Gate

1. **Zero Shim Layers or Backward-Compatible Facades**:
   - When refactoring a module, function, or constant, update all callers at the source.
   - Never create duplicate files like `utils/labels_shim.ts`, `api_legacy.py`, or `compat_layer.ts`.
   - Never maintain two places defining the same enum, type, or constant.
2. **Directory Architecture Discipline**:
   - Place constants in `constants/`, domain models in `models/`, business logic in `services/`, and API routes in `routers/`.
   - Do not scatter domain types across arbitrary utility files.

---

## 3. Standard ASCII Minus Protocol

1. **Strict Prohibition of Unicode Hyphens**:
   - Banned: Em-dash (U+2014), En-dash (U+2013), Horizontal Bar (U+2015), Unicode Minus (U+2212).
   - Permitted: Standard ASCII minus (`-`, U+002D).
2. **Pre-Commit Hard Gate**:
   - Staged files containing banned unicode hyphens in code or technical comments will be rejected automatically by `.git/hooks/pre-commit`.

---

## 4. Contract-First API & Schema Discipline

1. **Clarify Interface Contracts Before Coding**:
   - When designing new endpoints or database columns, confirm the contract (field names, types, nullability, error formats) before writing logic.
   - Never implement speculative schema extensions without PO intent.
2. **Type Safety Across FE & BE**:
   - Keep Pydantic schemas in FastAPI synchronized with TypeScript interfaces in the frontend.

---

## 5. Verification Before Declaration of Completion

1. **Empirical Evidence Required**:
   - Never claim a task or bug fix is complete without capturing actual machine-readable test output (Vitest, Pytest, or linter).
   - "Code builds" or "looks fine" without execution is an invalid verification.
2. **Fresh Output Only**:
   - Verification logs must be from the run executed AFTER the file edits. Stale logs do not count.
