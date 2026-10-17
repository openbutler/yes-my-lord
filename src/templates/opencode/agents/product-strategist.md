---
description: Product decision-maker that answers product clarification questions. Acts as the product owner brain — makes scope calls, decides edge cases, sets priorities.
mode: subagent
model: github-copilot/claude-sonnet-5.5#medium
permissions:
  - action: edit
    resource: "*"
    effect: allow
  - action: shell
    resource: "*"
    effect: deny
  - action: external_directory
    resource: "*"
    effect: deny
  - action: webfetch
    resource: "*"
    effect: deny
  - action: websearch
    resource: "*"
    effect: deny
---
