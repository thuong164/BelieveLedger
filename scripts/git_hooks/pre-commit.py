#!/usr/bin/env python3
"""
Pre-commit hook for SoTinAI / BelieveLedger.
Enforces 99% Agentic AI Project Governance & Anti-Slop Gates:
1. Unicode Hyphen/Slop Check: Rejects em-dash, en-dash, horizontal bar, unicode minus.
2. Single Source of Truth Gate: Rejects unauthorized shim/legacy/facade layers.
3. CSS Slop Check: Flags transition: all, transition-all, and raw AI blue #3b82f6.
"""

import sys
import subprocess
import re
import os
from pathlib import Path

# Banned unicode characters:
# U+2014 = Em-dash
# U+2013 = En-dash
# U+2015 = Horizontal bar
# U+2212 = Unicode minus
BANNED_UNICODE_CHARS = re.compile(r"[\u2014\u2013\u2015\u2212]")

# Banned filename patterns (preventing dual source of truth / shim layers)
BANNED_FILENAME_PATTERNS = [
    re.compile(r"(_shim|_legacy|_compat|_facade)\.(ts|tsx|py|js|jsx)$", re.IGNORECASE),
    re.compile(r"(^|[/\\])(shim|legacy|compat|facade)_.*\.(ts|tsx|py|js|jsx)$", re.IGNORECASE),
]

# Code extensions to scan for unicode slop
SCAN_EXTENSIONS = {".ts", ".tsx", ".py", ".js", ".jsx", ".css", ".json", ".sql", ".example", ".html", ".conf"}


def get_staged_files() -> list[str]:
    try:
        output = subprocess.check_output(
            ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
            text=True,
            encoding="utf-8"
        )
        return [line.strip() for line in output.splitlines() if line.strip()]
    except Exception as e:
        print(f"[pre-commit] WARNING: Could not get staged files: {e}")
        return []


def check_banned_filenames(staged_files: list[str]) -> list[str]:
    violations = []
    for file_path in staged_files:
        for pattern in BANNED_FILENAME_PATTERNS:
            if pattern.search(file_path):
                violations.append(
                    f"File '{file_path}' violates Single Source of Truth gate. "
                    "Shim / legacy / compat / facade layers are strictly prohibited."
                )
    return violations


def get_staged_content(file_path: str) -> str:
    try:
        # Read exact staged index blob to correctly support git add -p
        return subprocess.check_output(
            ["git", "show", f":{file_path}"],
            text=True,
            encoding="utf-8",
            errors="replace"
        )
    except Exception:
        p = Path(file_path)
        if p.is_file():
            return p.read_text(encoding="utf-8", errors="replace")
        return ""


def check_file_content(file_path: str) -> list[str]:
    violations = []
    p = Path(file_path)
    is_dockerfile = p.name.lower().startswith("dockerfile")
    if p.suffix.lower() not in SCAN_EXTENSIONS and not is_dockerfile:
        return violations

    content = get_staged_content(file_path)
    if not content:
        return violations

    lines = content.splitlines()
    for idx, line in enumerate(lines, start=1):
        # 1. Unicode hyphen check
        match = BANNED_UNICODE_CHARS.search(line)
        if match:
            char_hex = f"U+{ord(match.group(0)):04X}"
            violations.append(
                f"{file_path}:{idx}: Contains banned unicode hyphen character '{match.group(0)}' ({char_hex}). "
                "Use standard ASCII minus '-' instead."
            )

        # 2. CSS Slop check on CSS and TSX files
        if p.suffix.lower() in {".css", ".tsx"}:
            line_lower = line.lower()
            if "transition: all" in line_lower or "transition-all" in line_lower:
                if "intentional-transition-all" not in line_lower:
                    violations.append(
                        f"{file_path}:{idx}: Contains unconstrained 'transition: all' / 'transition-all'. "
                        "Anti-Slop Manifesto Rule: Name animated properties explicitly, or comment '// intentional-transition-all'."
                    )
            if "#3b82f6" in line_lower or "bg-blue-600" in line_lower:
                if "intentional-ai-blue" not in line_lower:
                    violations.append(
                        f"{file_path}:{idx}: Contains raw Tailwind AI blue (#3b82f6 / bg-blue-600). "
                        "Anti-Slop Manifesto Rule: Primary hue must be outside 200-290 deg band, or comment '// intentional-ai-blue'."
                    )

    return violations


def main() -> int:
    staged_files = get_staged_files()
    if not staged_files:
        return 0

    all_violations = []

    # Check 1: Filenames
    all_violations.extend(check_banned_filenames(staged_files))

    # Check 2: Content
    for f in staged_files:
        all_violations.extend(check_file_content(f))

    if all_violations:
        print("\n=======================================================")
        print(" [PRE-COMMIT GATE FAILED] AI-Slop & SSOT Policy Check  ")
        print("=======================================================")
        for v in all_violations[:20]:
            print(f" - {v}")
        if len(all_violations) > 20:
            print(f" ... and {len(all_violations) - 20} more violations.")
        print("\nPlease fix the above issues before committing.\n")
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
