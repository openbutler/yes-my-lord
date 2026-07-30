#!/usr/bin/env bash
# Auto-learn hook: extracts non-obvious learnings from session transcript
# Runs on Stop hook, uses Kimi CLI to analyze the session

set -euo pipefail

# Read hook input from stdin
INPUT=$(cat)

# Extract transcript path from hook input
TRANSCRIPT_PATH=$(echo "$INPUT" | jq -r '.transcript_path // empty' 2>/dev/null)

if [ -z "$TRANSCRIPT_PATH" ] || [ ! -f "$TRANSCRIPT_PATH" ]; then
  exit 0
fi

# Check kimi is available
if ! command -v kimi &>/dev/null; then
  exit 0
fi

# Get project root (git root or current dir)
PROJECT_ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)

# Extract last 200 lines of transcript (recent context, keep payload small)
TRANSCRIPT=$(tail -200 "$TRANSCRIPT_PATH")

# Read existing root AGENTS.md if present
EXISTING_AGENTS=""
if [ -f "$PROJECT_ROOT/AGENTS.md" ]; then
  EXISTING_AGENTS=$(cat "$PROJECT_ROOT/AGENTS.md")
fi

# Build the prompt
PROMPT="Analyze this coding session transcript and extract non-obvious learnings.

Here is the existing AGENTS.md:

${EXISTING_AGENTS}

---

Here is the session transcript (last 200 lines):

${TRANSCRIPT}

---

Rules:
- Only extract NON-OBVIOUS discoveries (hidden relationships, debugging breakthroughs, API quirks, files that must change together)
- Skip obvious facts, standard behavior, session-specific details
- Keep entries to 1-3 lines per insight
- Output ONLY a markdown section to append, or \"NO_LEARNINGS\" if nothing worth saving

Format your output as:
## Learnings (auto-extracted)
- [learning 1]
- [learning 2]"

# Call Kimi CLI in print mode (non-interactive, stdout only)
LEARNINGS=$(echo "$PROMPT" | kimi --print --final-message-only 2>/dev/null || true)

# Skip if no learnings or error
if [ -z "$LEARNINGS" ] || echo "$LEARNINGS" | grep -q "NO_LEARNINGS"; then
  exit 0
fi

# Append to AGENTS.md
if [ -f "$PROJECT_ROOT/AGENTS.md" ]; then
  if grep -q "## Learnings (auto-extracted)" "$PROJECT_ROOT/AGENTS.md"; then
    # Append only the bullet points (skip the header)
    echo "$LEARNINGS" | grep "^-" >> "$PROJECT_ROOT/AGENTS.md"
  else
    printf "\n\n%s\n" "$LEARNINGS" >> "$PROJECT_ROOT/AGENTS.md"
  fi
else
  echo "$LEARNINGS" > "$PROJECT_ROOT/AGENTS.md"
fi

exit 0
