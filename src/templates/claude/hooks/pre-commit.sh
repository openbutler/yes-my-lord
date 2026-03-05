#!/usr/bin/env bash
set -euo pipefail

# Pre-commit hook for {{projectName}}
# Runs linting and type checking on staged files before allowing a commit.

echo "Running pre-commit checks..."

# Detect package manager
if [ -f "bun.lockb" ] || [ -f "bun.lock" ]; then
  PM="bun"
elif [ -f "pnpm-lock.yaml" ]; then
  PM="pnpm"
elif [ -f "yarn.lock" ]; then
  PM="yarn"
elif [ -f "package-lock.json" ]; then
  PM="npm"
elif [ -f "requirements.txt" ] || [ -f "pyproject.toml" ]; then
  PM="python"
elif [ -f "Cargo.toml" ]; then
  PM="cargo"
elif [ -f "go.mod" ]; then
  PM="go"
else
  echo "No recognized package manager found. Skipping checks."
  exit 0
fi

# Run lint
echo "Linting..."
case "$PM" in
  bun|pnpm|yarn|npm)
    $PM run lint 2>/dev/null || { echo "Lint failed."; exit 1; }
    ;;
  python)
    if command -v ruff &>/dev/null; then
      ruff check . || { echo "Lint failed."; exit 1; }
    fi
    ;;
  cargo)
    cargo clippy --quiet -- -D warnings || { echo "Lint failed."; exit 1; }
    ;;
  go)
    if command -v golangci-lint &>/dev/null; then
      golangci-lint run || { echo "Lint failed."; exit 1; }
    fi
    ;;
esac

# Run type check
echo "Type checking..."
case "$PM" in
  bun|pnpm|yarn|npm)
    if [ -f "tsconfig.json" ]; then
      $PM run typecheck 2>/dev/null || npx tsc --noEmit 2>/dev/null || { echo "Type check failed."; exit 1; }
    fi
    ;;
  python)
    if command -v mypy &>/dev/null; then
      mypy . || { echo "Type check failed."; exit 1; }
    fi
    ;;
  cargo)
    cargo check --quiet || { echo "Type check failed."; exit 1; }
    ;;
  go)
    go vet ./... || { echo "Type check failed."; exit 1; }
    ;;
esac

echo "Pre-commit checks passed."
