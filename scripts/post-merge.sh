#!/usr/bin/env bash
set -euo pipefail

# Run from the project root, including when invoked from another directory.
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "Installing the merged lockfile's dependencies..."
npm ci --include=dev --no-audit --no-fund

echo "Checking discovery and content-project behavior..."
npm test

echo "Checking types and building the application..."
npm run build

# Replit reconciles/restarts workflows after this script succeeds.
