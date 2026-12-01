# yes-my-lord

Scaffold production-ready AI agent configs for **Claude Code**, **VS Code + Copilot**, and **OpenCode**. One command bootstraps any repo with the right structure — agent rules, skill templates, hooks, commands, and MCP configs.

## Install & Run

```bash
bunx yes-my-lord
```

### Run it from a clone with `bun link`

If you cloned this repo (or want to try local changes), `bun link` makes the `yes-my-lord` command available in every folder, without publishing anything.

Requirements: [Bun](https://bun.sh) installed, with `~/.bun/bin` on your `PATH`.

```bash
# 1. Once, inside this repo
git clone <this-repo-url> yes-my-lord
cd yes-my-lord
bun install
bun link                      # registers the `yes-my-lord` command globally

# 2. Anywhere else
cd ~/projects/my-app
yes-my-lord                   # interactive wizard
yes-my-lord --dry-run         # preview, writes nothing
yes-my-lord -y -i opencode claude --features rules skills hooks agents
```

Because the link points at your clone, edits to `src/` and `src/templates/` apply immediately. There is no rebuild step.

To remove it:

```bash
cd yes-my-lord
bun unlink
```

If the shell says `command not found: yes-my-lord`, add Bun's bin folder to your `PATH` (`export PATH="$HOME/.bun/bin:$PATH"` in `~/.zshrc` or `~/.bashrc`) and open a new terminal.

## Usage

### Interactive wizard

```bash
yes-my-lord
```

Walks you through: project language → IDEs → features → individual files → scope.

### Presets

```bash
# Pre-fills wizard — you can still adjust selections
yes-my-lord --preset fullstack-ts

# Skip wizard entirely with -y
yes-my-lord --preset fullstack-ts -y

# Built-in presets: fullstack-ts, python-ml, minimal, all-ides
```

### Create / edit presets

```bash
# Create a new preset via the wizard
yes-my-lord --edit my-stack

# Edit an existing preset
yes-my-lord --edit fullstack-ts

# Use your custom preset
yes-my-lord --preset my-stack
```

Presets are saved as JSON in `presets/<name>.json`.

### Add individual templates later

```bash
yes-my-lord --add skills          # pick which skills to add
yes-my-lord --add rules           # pick which rules to add
```

### Flags

| Flag | Short | Description |
|------|-------|-------------|
| `--preset <name>` | `-p` | Pre-fill wizard with a preset (add `-y` to skip wizard) |
| `--edit <name>` | `-e` | Create or edit a preset via the wizard |
| `--add <feature>` | `-a` | Add individual templates from a feature |
| `--dry-run` | | Show what would be created without writing |
| `--force` | `-f` | Overwrite existing files without prompting |
| `--skip-existing` | | Skip all existing files without prompting |
| `--global` | `-g` | Install to global IDE config dirs (`~/.claude`, etc.) |
| `--scope <scope>` | | Install scope: `local` or `global` |
| `--yes` | `-y` | Accept all defaults (non-interactive) |
| `--langs <languages...>` | `-l` | Project languages: `typescript`, `python`, `rust`, `go`, `generic` |
| `--ides <ides...>` | `-i` | IDEs to configure: `claude`, `vscode`, `opencode` |
| `--features <features...>` | | Features to include: `rules`, `skills`, `hooks`, `agents`, `settings` (default with `-y`: `rules skills hooks`) |
| `--version` | `-V` | Print version |
| `--help` | `-h` | Show help |

### Flag combinations

```bash
# Dry run a preset
yes-my-lord --preset fullstack-ts --dry-run

# Force overwrite with a preset globally
yes-my-lord -p all-ides -f -g

# Non-interactive with auto-detected language
yes-my-lord -y

# Non-interactive, force, specific language
yes-my-lord -y -f -l python

# Add just skills, force overwrite
yes-my-lord --add skills --force

# Add rules globally
yes-my-lord --add rules --global

# Create a preset, then use it
yes-my-lord --edit my-stack
yes-my-lord --preset my-stack -y -f
```

## OpenCode Claude subscription auth

The OpenCode template enables [`opencode-claude-auth@latest`](https://github.com/griffinmartin/opencode-claude-auth). It requires OpenCode 2 and Claude Code installed and authenticated. After installing the template, restart OpenCode, run `/connect`, choose **Anthropic → Import Claude Code subscription**, then use the Anthropic model IDs configured in `.opencode/agents/`. Some design-workflow options explicitly select other providers and require those providers to be connected. If you enable the Context7 MCP server, set `CONTEXT7_API_KEY` in the environment. The plugin is community-maintained; review its README and Anthropic's current subscription terms before using subscription credentials from OpenCode.

## Adding a new IDE

Just create a folder under `src/templates/<ide-name>/` with feature subdirectories:

```
src/templates/devin/
├── rules/
│   └── devin-rules.md
└── mcp/
    └── mcp.json
```

It auto-discovers and shows up in the wizard. No code changes needed.

For custom destination paths, add an entry to `DEST_OVERRIDES` in `src/core/resolver.ts`.

## Adding a new template

Drop a file in the right folder:

```
src/templates/claude/skills/my-new-skill.md
```

Use `{{projectName}}` and `{{language}}` as template variables — they get replaced at scaffold time.

## Local Development

```bash
# Install dependencies
bun install

# Run directly
bun run src/index.ts
bun run src/index.ts --preset fullstack-ts --dry-run
bun run src/index.ts --add skills

# Or use the dev script
bun dev

# Link globally (then run from any directory)
bun link
cd /tmp/my-project
yes-my-lord

# Test as if published via npm
npm pack                            # creates yes-my-lord-0.1.0.tgz
cd /tmp/my-project
bunx /path/to/yes-my-lord-0.1.0.tgz

# Lint
bun run lint

# Build compiled binaries
bun run build
```

## Project Structure

```
src/
├── index.ts              # Entrypoint
├── cli.ts                # Commander flag setup
├── wizard.ts             # @clack/prompts interactive flow
├── core/
│   ├── renderer.ts       # {{var}} template interpolation
│   ├── resolver.ts       # Maps selections → template entries (auto-discovered)
│   ├── installer.ts      # Reads templates + writes output
│   └── fs.ts             # Safe file writing (dry-run, overwrite prompt)
├── templates/            # Drop files here — auto-discovered
│   ├── claude/
│   ├── vscode/
│   └── opencode/
├── presets/
│   └── index.ts          # Named presets (fullstack-ts, etc.)
├── types/
│   └── index.ts
└── utils/
    ├── detect.ts         # Auto-detect language from project files
    ├── discover.ts       # Auto-discover IDEs, features, files from templates/
    └── paths.ts          # Resolve dest paths (local vs global)
```
