---
name: anima
description: Create crafted, accurate visualizations of anatomy, physiology, cells, drugs and molecular biology as interactive SVG figures with sourced numbers, or as still figures for papers, posters and slides. Use for biological explainers, educational illustrations and research figures.
---

# Anima Pub figures

This plugin's folder is the Anima Pub repository: it is two levels above this file. Call it "the repository" and run every command from there with Node 18 or later (`node --version`; if `node` is not on the PATH, ask where Node is installed).

Read the repository's main [SKILL.md](../../SKILL.md) in full now and follow it: its workflow, craft rules, sourcing rules and limits all apply. Open the reference files it names only when the task needs them.

Related skills in this plugin:

- **pub-figure**: the person gives a manuscript, draft, poster or grant and wants a figure from it.
- **pub-icons**: find, build, check or add icons in the library.
- **pub-sources**: molecules from PubChem, proteins from PDB, UniProt and AlphaFold, pathways from WikiPathways.

## Where output goes

The plugin folder can be replaced when the plugin updates. Write figures and exports into the person's own project folder (pass `--out` with an absolute path), not into the plugin folder. To add icons or molecules to the library for good, work in a clone of the repository instead of the installed plugin.
