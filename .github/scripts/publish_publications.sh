#!/usr/bin/env bash
set -euo pipefail

if ! git diff --quiet HEAD -- assets/publications.json; then
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  git add -- assets/publications.json
  git commit --only -m "chore(publications): sync from Scopus" \
    -m "Co-authored-by: copilot-swe-agent[bot] <198982749+Copilot@users.noreply.github.com>" \
    -- assets/publications.json
  if [ -n "${GH_TOKEN:-}" ]; then
    auth="$(printf 'x-access-token:%s' "$GH_TOKEN" | base64 | tr -d '\n')"
    GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=http.https://github.com/.extraheader \
      GIT_CONFIG_VALUE_0="AUTHORIZATION: basic $auth" \
      git push origin HEAD:refs/heads/main
  else
    git push origin HEAD:refs/heads/main
  fi
fi

echo "revision=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
