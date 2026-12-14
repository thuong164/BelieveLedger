#!/usr/bin/env python3
"""
Commit-msg hook for SoTinAI / BelieveLedger.
Enforces Conventional Commits and Anti-Hype / Anti-Slop commit message policies.
"""

import sys
import re
from pathlib import Path

# Conventional commit regex:
# Example: feat(portal): add progressive loading
# Example: fix: resolve token expiration
CONVENTIONAL_PATTERN = re.compile(
    r"^(feat|fix|security|refactor|chore|docs|test|perf|build|ci)(\([a-zA-Z0-9_\-\/.]+\))?:\s+.+$"
)

# Vague messages banned
BANNED_VAGUE_MESSAGES = {
    "fix code", "update", "update code", "update files", "fix bug", "fix bugs",
    "changes", "misc", "wip", "clean code", "refactor", "bugfix", "hotfix"
}

# AI Slop / Hype words banned in commit messages (including inflected forms: delving, leveraging, robustly)
BANNED_HYPE_ROOTS = re.compile(
    r"\b(robust|seamless|game-changer|delv|leverag|transformat|cutting-edge|next-gen|groundbreak)\w*\b",
    re.IGNORECASE
)

# Unicode hyphens banned
BANNED_UNICODE_CHARS = re.compile(r"[\u2014\u2013\u2015\u2212]")


def check_commit_message(msg_file_path: str) -> list[str]:
    violations = []
    p = Path(msg_file_path)
    if not p.is_file():
        return [f"Cannot read commit message file: {msg_file_path}"]

    content = p.read_text(encoding="utf-8", errors="replace").strip()
    if not content:
        return ["Commit message cannot be empty."]

    first_line = content.splitlines()[0].strip()

    # Skip automated merge / squash / revert commits
    if first_line.startswith(("Merge ", "Revert ", "Apply suggested changes")):
        return []

    # 1. Unicode hyphen check
    match = BANNED_UNICODE_CHARS.search(first_line)
    if match:
        char_hex = f"U+{ord(match.group(0)):04X}"
        violations.append(
            f"Commit message contains banned unicode character '{match.group(0)}' ({char_hex}). "
            "Use standard ASCII minus '-' instead."
        )

    # 2. Conventional commit structure check
    if not CONVENTIONAL_PATTERN.match(first_line):
        violations.append(
            f"Commit message does not match Conventional Commits format: '<type>(<scope>): <description>'.\n"
            f"  Given: '{first_line}'\n"
            f"  Valid types: feat, fix, security, refactor, chore, docs, test, perf, build, ci."
        )

    # 3. Vague message check
    subject = first_line.split(":", 1)[-1].strip().lower() if ":" in first_line else first_line.lower()
    if subject in BANNED_VAGUE_MESSAGES or len(subject) < 5:
        violations.append(
            f"Commit message subject '{subject}' is too vague. Explain the exact change and root cause."
        )

    # 4. AI Hype / Slop words check
    match_hype = BANNED_HYPE_ROOTS.search(first_line)
    if match_hype:
        violations.append(
            f"Commit message contains banned AI hype word: '{match_hype.group(0)}'. Use factual, descriptive technical language."
        )

    return violations


def main() -> int:
    if len(sys.argv) < 2:
        print("[commit-msg] Missing commit message file path argument.")
        return 1

    msg_file = sys.argv[1]
    violations = check_commit_message(msg_file)

    if violations:
        print("\n=========================================================")
        print(" [COMMIT-MSG GATE FAILED] Conventional Commit Violation   ")
        print("=========================================================")
        for v in violations:
            print(f" - {v}")
        print("\nPlease amend your commit message according to GEMINI.md & AGENTS.md rules.\n")
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
