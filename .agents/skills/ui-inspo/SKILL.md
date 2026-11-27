---
name: ui-inspo
description: Use Inspo MCP for real-world UI design inspiration, canonical React/Tailwind reference components, color palettes, and modern layouts. Activate when designing or refining UI screens, components, landing pages, or dashboards.
---

# UI Design Inspiration with Inspo MCP

This skill guides the use of **Inspo MCP** to produce world-class, professional UI/UX designs rather than generic "AI-default" styling.

## Available Inspo MCP Tools

| Tool | Purpose | Example Usage |
|---|---|---|
| `recommend` | Design orchestrator based on a brief | `recommend({ brief: "modern student education portal", mode: "dark" })` |
| `find_components` | Real-world website exemplars for specific UI components | `find_components({ type: "hero", style: "minimalism" })` |
| `find_reference_components` | Browse canonical component archetypes | `find_reference_components({ type: "cta" })` |
| `get_reference_jsx` | Get copy-pasteable canonical JSX with Tailwind tokens | `get_reference_jsx({ type: "hero", id: "marquee" })` |
| `get_collection` | Curated collections of award-winning site designs | `get_collection({ slug: "editorial-layouts" })` |

## Workflow for UI Tasks

1. **Brief & Recommendation**:
   Call `recommend` with the user's project context (e.g. academic peer-to-peer exchange, student mentoring platform).
2. **Review Reference Components**:
   Inspect real-world macrostructures (bento-grid, feature-stack, clean card layouts).
3. **Retrieve Canonical JSX**:
   Use `get_reference_jsx` for production-grade, accessible JSX structures.
4. **Adapt to Project Tokens**:
   Adapt styles using the project's existing design system (Tailwind CSS, brand colors, dark/light theme support).
