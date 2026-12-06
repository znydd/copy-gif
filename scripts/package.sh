#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="${ROOT_DIR}/dist"
VERSION="$(node -p "require('${ROOT_DIR}/manifest.json').version")"
OUT_ZIP="${DIST_DIR}/copy-gif-v${VERSION}.zip"

mkdir -p "${DIST_DIR}"
rm -f "${OUT_ZIP}"

(
  cd "${ROOT_DIR}"
  zip -r "${OUT_ZIP}" \
    manifest.json \
    popup.html \
    src \
    asset/icons \
    -x "*.DS_Store"
)

echo "Built Chrome Web Store package: ${OUT_ZIP}"
ls -lh "${OUT_ZIP}"
