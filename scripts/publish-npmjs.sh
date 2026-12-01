#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "${root}"
version="$(node -p "require('./package.json').version")"
if npm view "@local-hosting/geotypes@${version}" version --registry=https://registry.npmjs.org >/dev/null 2>&1; then
  echo "publish-npmjs: @local-hosting/geotypes@${version} already on npmjs; ok"
  exit 0
fi
if [[ "${GITHUB_ACTIONS:-}" != "true" ]]; then
  if ! npm whoami --registry=https://registry.npmjs.org >/dev/null 2>&1; then
    echo "publish-npmjs: npm login or use GitHub Actions (Trusted Publishing)" >&2
    exit 1
  fi
fi
publish_args=(--access public --registry=https://registry.npmjs.org --@local-hosting:registry=https://registry.npmjs.org)
if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
  publish_args+=(--provenance)
  publish_args+=(--ignore-scripts)
fi
npm publish "${publish_args[@]}"
echo "publish-npmjs OK"