#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm exec tsx scripts/record.ts
pnpm run render:nvenc
echo "Done: out/hkd-cinema-demo.mp4 (or believeledger-hkd-demo-1080p60.mp4 after rename)"
