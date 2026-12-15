#!/usr/bin/env bash
# Lists commits on vifug-lyrics main that have not been ported to Vifug-app yet,
# and keeps one open issue (label "lyrics-sync") up to date with that list.
#
# The last ported vifug-lyrics commit is recorded in .sync/lyrics-ported.
# Whoever ports a change updates that file in the same commit.
#
# Env: GH_TOKEN (issues: write), GITHUB_REPOSITORY. DRY_RUN=1 prints the issue
# body instead of touching GitHub.
set -euo pipefail

SRC="${SRC_REPO:-Letvicdoit/vifug-lyrics}"
SRC_BRANCH="${SRC_BRANCH:-main}"
REPO="${GITHUB_REPOSITORY:-abahvictor360-sketch/Vifug-app}"
LABEL="lyrics-sync"
TITLE="Changes in vifug-lyrics not yet in Vifug-app"
LAST="$(tr -d '[:space:]' < .sync/lyrics-ported)"

# Paths that only exist in vifug-lyrics: a commit that touches nothing else
# is listed as "nothing to port".
SKIP_RE='^(packages/(tablet|tv)/|receiver/|blog-src/|media/|install\.(sh|ps1)$|packages/web/src/embedded/|packages/desktop/electron/(tvcast|beacon)\.ts$|\.github/workflows/(tablet|tv|receiver)-build\.yml$)'

cmp="$(gh api "repos/$SRC/compare/$LAST...$SRC_BRANCH")"
status="$(jq -r .status <<<"$cmp")"
total="$(jq -r .total_commits <<<"$cmp")"

# Single-parent commits only: a merge commit's own changes are already listed
# as the commits it brings in (squash merges have one parent and are kept).
mapfile -t shas < <(jq -r '.commits[] | select((.parents | length) == 1) | .sha' <<<"$cmp")

body="$(mktemp)"
port_rows=""
skip_rows=""
port_count=0
for sha in "${shas[@]}"; do
  c="$(gh api "repos/$SRC/commits/$sha")"
  subject="$(jq -r '.commit.message | split("\n")[0] | gsub("\\|"; "\\|")' <<<"$c")"
  date="$(jq -r '.commit.author.date[0:10]' <<<"$c")"
  files="$(jq -r '.files[].filename' <<<"$c")"
  relevant="$(grep -vE "$SKIP_RE" <<<"$files" || true)"
  short="${sha:0:7}"
  link="[\`$short\`](https://github.com/$SRC/commit/$sha)"
  if [[ -n "$relevant" ]]; then
    n="$(wc -l <<<"$relevant" | tr -d ' ')"
    port_rows+="| $date | $link | $subject | $n |"$'\n'
    port_count=$((port_count + 1))
  else
    skip_rows+="- $link $subject"$'\n'
  fi
done

{
  echo "vifug-lyrics \`$SRC_BRANCH\` has **$port_count** commit(s) to port to Vifug-app."
  echo
  echo "Last ported: [\`${LAST:0:7}\`](https://github.com/$SRC/commit/$LAST) (from \`.sync/lyrics-ported\`)."
  if [[ "$status" == "diverged" ]]; then
    echo
    echo "> The recorded commit is no longer on \`$SRC_BRANCH\` (history was rewritten). Check by hand which changes are missing."
  fi
  if [[ "$total" -gt 250 ]]; then
    echo
    echo "> More than 250 commits behind; only the first 250 are listed."
  fi
  echo
  if [[ -n "$port_rows" ]]; then
    echo "| Date | Commit | Change | Files to look at |"
    echo "|---|---|---|---|"
    printf '%s' "$port_rows"
    echo
  fi
  if [[ -n "$skip_rows" ]]; then
    echo "<details><summary>Only touch parts Vifug-app does not have (tablet, TV, Receiver, …): nothing to port</summary>"
    echo
    printf '%s' "$skip_rows"
    echo "</details>"
    echo
  fi
  echo "### How to close this"
  echo
  echo "Port each change into Vifug-app (adapt it to the app's code, see \`CLAUDE.md\`), then set \`.sync/lyrics-ported\` to the newest vifug-lyrics commit you have ported, in the same commit. This issue updates itself every day and closes when nothing is left."
} > "$body"

if [[ "${DRY_RUN:-}" == "1" ]]; then
  cat "$body"
  exit 0
fi

gh api -X POST "repos/$REPO/labels" -f name="$LABEL" -f color=f9d0c4 \
  -f description="vifug-lyrics changes waiting to be ported" >/dev/null 2>&1 || true
issue="$(gh api "repos/$REPO/issues?labels=$LABEL&state=open&per_page=1" -q '.[0].number // empty')"

pending=$(( port_count + $(printf '%s' "$skip_rows" | grep -c . || true) ))
if [[ "$pending" -eq 0 && "$status" != "diverged" ]]; then
  if [[ -n "$issue" ]]; then
    gh api -X POST "repos/$REPO/issues/$issue/comments" \
      -f body="Vifug-app is up to date with vifug-lyrics (\`${LAST:0:7}\`). Closing." >/dev/null
    gh api -X PATCH "repos/$REPO/issues/$issue" -f state=closed >/dev/null
    echo "Up to date; closed #$issue."
  else
    echo "Up to date."
  fi
  exit 0
fi

if [[ -n "$issue" ]]; then
  gh api -X PATCH "repos/$REPO/issues/$issue" -f title="$TITLE" -F body=@"$body" >/dev/null
  echo "Updated #$issue ($port_count to port)."
else
  issue="$(gh api -X POST "repos/$REPO/issues" -f title="$TITLE" -F body=@"$body" \
    -f "labels[]=$LABEL" -q .number)"
  echo "Opened #$issue ($port_count to port)."
fi
