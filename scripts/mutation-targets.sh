#!/usr/bin/env bash
# Comma-separated logic files a PR must leave without surviving mutants: every changed
# source file plus every source a changed test imports. Components and screens, the word
# lists, audio, i18n setup, React hooks and context glue, and type-only modules stay out.
set -euo pipefail
base="$1"

resolve() {
  local p="$1"
  for c in "$p" "$p.ts" "$p.tsx" "$p/index.ts"; do [ -f "$c" ] && { echo "$c"; return; }; done
}

# A deleted test counts too, through the imports it had on the base branch.
# A moved test does not: relocating it changes nothing about what it kills.
git diff --name-only --find-renames --diff-filter=AMD "$base"...HEAD -- src tests |
  while read -r f; do
    case "$f" in
      tests/*.test.ts | tests/*.test.tsx)
        { [ -f "$f" ] && cat "$f" || git show "$base:$f"; } |
          grep -oE "from '[^']+'" | sed -E "s/from '(.*)'/\1/" |
          while read -r spec; do
            case "$spec" in
              @/*) resolve "src/${spec#@/}" ;;
              .*) resolve "$(realpath -m --relative-to=. "$(dirname "$f")/$spec")" ;;
            esac
          done
        ;;
      *) [ -f "$f" ] && echo "$f" ;;
    esac
  done |
  grep -E '^src/.*\.tsx?$' |
  grep -vE '\.d\.ts$|\.tsx$|^src/content/categories/|^src/presentation/audio/|^src/presentation/i18n/|^src/presentation/components/use[A-Z][A-Za-z]+\.ts$|^src/presentation/state/(gameContext|useGame)\.ts$|/types\.ts$' |
  sort -u | paste -sd, -
