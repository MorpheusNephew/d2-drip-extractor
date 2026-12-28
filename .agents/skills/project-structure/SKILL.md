---
name: project-structure
description: Choose or review file placement for D2 components, hooks, CSS Modules, exports, provider adapters and shared Destiny data.
---

# D2 code placement

Read the [organization rules](../../../AGENTS.md#code-organization) and applicable nested guidance. Trace the caller through the API and export before moving files. For advice, return the proposed paths and import direction. Edit only when requested.

1. Follow the [outfit example](../../../docs/workflows/README.md#example-add-outfit-preferences). Keep the view, CSS Module, named barrel and private hooks in the component folder. Extend an existing hook for the same state. Share behavior at the nearest common owner once a second consumer needs it.
2. Import public names through the folder entry point and use direct sibling imports inside it. Trace the client import graph. Keep provider code, Bungie secrets and snapshot management on the server. Share type-only contracts across the boundary.
3. Check for stale imports and duplicates. For changes run lint, TypeScript and tests. Build for boundary changes. Verify the collection, outfit and downloaded JSON still agree when data paths change.
