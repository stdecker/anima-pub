---
name: pub-sources
description: Bring structures from public databases into Anima Pub figures - a molecule from PubChem drawn in house style, a protein from the PDB or a predicted model from AlphaFold DB with UniProt membrane regions, or a WikiPathways pathway to trace. Use when someone names a compound, protein, gene, UniProt accession, PDB ID or pathway for a figure.
---

# Molecules, proteins and pathways

The repository is the folder two levels above this file. Run every command from there.

The names and IDs you look up are sent to these public services. Send only general science terms (compound, gene, protein, pathway names and public IDs), never confidential or unpublished details.

## Molecules (PubChem)

```sh
node scripts/fetch-molecule.mjs caffeine            # adds it to assets/molecules/ and the icon library
node scripts/fetch-molecule.mjs glucose --as glucose-pubchem   # built-in names are never overwritten
node scripts/fetch-molecule.mjs --list
```

The structure is checked against PubChem's formula. Cite the CID, which is saved with the molecule.

## Proteins (PDB, UniProt, AlphaFold DB)

```sh
node scripts/fetch-protein.mjs 1J4N                                 # a PDB entry
node scripts/fetch-protein.mjs P41181                               # a UniProt accession: lists PDB structures and membrane regions
node scripts/fetch-protein.mjs --gene AQP2 --organism "Homo sapiens"
node scripts/fetch-protein.mjs P41181 --alphafold --as aqp2-model    # predicted model when there is no measured structure
```

- Prefer a measured structure. Use an AlphaFold model only when there is none, and keep "predicted model" in the title and caption.
- AlphaFold models are CC BY 4.0: give the citation the command prints.
- AlphaFold gives one chain, so say so when the real protein forms a complex.

## Pathways (WikiPathways)

```sh
node scripts/fetch-pathway.mjs glycolysis --species "Homo sapiens"   # search
node scripts/fetch-pathway.mjs WP534                                 # download to tracing/pathways/WP534/
```

Pathways are CC0 and are saved for reference and tracing, not shipped as icons. Redraw them with library icons and cite the WP ID.

## Licences

The "Outside sources" table in `README.md` lists each source's licence and credit rule. Report the credit lines the person must include.
