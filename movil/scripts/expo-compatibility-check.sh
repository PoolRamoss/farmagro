#!/usr/bin/env bash
# Verifies that every dependency matches the installed Expo SDK.
# Exit code 0 means aligned; anything else lists the packages to fix with `npx expo install --fix`.
# Record the output in docs/expo-compatibility.md after dependency changes.
set -euo pipefail

echo "Expo SDK: $(node -p "require('./package.json').dependencies.expo")"
npx expo install --check
npx expo-doctor
