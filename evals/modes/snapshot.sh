#!/usr/bin/env bash
# A frozen copy of one commit to test, so that edits made meanwhile do not change what is measured.
#   evals/modes/snapshot.sh DIR [COMMIT]     only files in git, and without the held-out questions and results
set -e
repo=$(cd "$(dirname "$0")/../.." && pwd); dir=$1; commit=${2:-HEAD}
mkdir -p "$dir"
git -C "$repo" archive "$commit" -- . ':(exclude,glob)**/*heldout*' | tar -x -C "$dir"
git -C "$repo" rev-parse "$commit" > "$dir/COMMIT"
cd "$dir" && CI=1 npx -y pnpm@11.25.0 install --offline --frozen-lockfile
mkdir -p evals/.cache
