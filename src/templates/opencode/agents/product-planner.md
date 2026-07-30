---
description: Product Team Lead - Orchestrates the entire Product Team pipeline. Spawns ux-researcher, product-strategist, and prd-clarifier, runs the dual-voice loop, then writes requirements and team review.
mode: subagent
model: opencode-go/deepseek-v4-pro
temperature: 0.1
permission:
  edit: allow
  bash: deny
  external_directory: deny
  task:
    "*": deny
    ux-researcher: allow
    product-strategist: allow
    prd-clarifier: allow
  webfetch: deny
  websearch: deny
---
