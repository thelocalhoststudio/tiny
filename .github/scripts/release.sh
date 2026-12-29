#!/bin/bash
# Tags the current commit and publishes a GitHub release when package.json has a
# version that is not tagged yet. Run by .github/workflows/test.yml on main.
set -euo pipefail

VERSION="$(jq -r .version package.json)"
TAG="v$VERSION"

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "::error::package.json version '$VERSION' is not in the form 1.2.3"
  exit 1
fi

if [[ -n "$(git ls-remote --tags origin "refs/tags/$TAG")" ]]; then
  echo "$TAG is already released"
  exit 0
fi

# The text between this version's heading and the next one.
NOTES="$(awk -v heading="## [$VERSION]" '
  index($0, "## [") == 1 { on = (index($0, heading) == 1); next }
  on
' CHANGELOG.md)"

if [[ -z "${NOTES//[[:space:]]/}" ]]; then
  echo "::error::CHANGELOG.md has no notes under '## [$VERSION]'. Add them, and $TAG is released on the next push to main."
  exit 1
fi

gh release create "$TAG" --target "$(git rev-parse HEAD)" --title "Tiny $VERSION" --notes "$NOTES"
