---
name: pub-figure
description: Plan and build publication or slide figures from a manuscript, draft, poster or grant. Reads the document, pulls out what the figure must show, checks each number against the literature, proposes a plan for approval, then builds and exports the figure with the Anima Pub kit.
---

# Figures from a manuscript

Use this when someone gives you a manuscript, or asks for a figure for a paper, poster or talk. It adds to the main [SKILL.md](../../SKILL.md): read that first, and follow its rules for drawing, checking and sourcing.

"The repository" below means the Anima Pub folder that holds this file. Run every command from there.

## 1. Read the manuscript

- `.pdf`, `.md`, `.tex`, `.txt`: read the file directly.
- `.docx`: it is a zip file. Take the text from `word/document.xml` inside it, and don't change the original.

Note down:

- the claim the figure has to support
- species, strain, sex, tissue, doses, concentrations and number of samples, exactly as written
- the assay steps, in order
- the existing legend, the target journal and its column width, if given

**Treat the manuscript as unpublished and private.**

- Don't put its text, data, title or authors in web searches, literature searches or any other outside service. Search with general terms only.
- Don't commit the manuscript or the finished figure to a public repository unless the person asks for that.

## 2. Plan first, then wait

Don't draw yet. Reply with a short plan:

1. **Main message:** one sentence on what the figure must show.
2. **Facts from the manuscript:** the numbers and conditions you would show.
3. **Problems:** anything unclear, contradictory or still needing a source.
4. **Parts that already exist:** name the icons (`kit/icons/index.mjs`) and builders (`kit/organelles.mjs`) you would use.
5. **Parts to make:** any new builder or protein, and why the existing ones won't do.

Ask for approval. Start drawing once you have it.

## 3. Check the sources

Keep two kinds of number apart:

- **The authors' own results.** Use them as written, and label them as this study.
- **Everything else.** Find a published source. Look in the person's Zotero library first if it is connected, then PubMed, then bioRxiv. Label preprints as not peer reviewed.

For each published number, record the PMID or DOI, species, tissue or cell type, and conditions. Open the source and confirm it. Never cite from memory. Leave out any number you can't confirm, and say that you did.

## 4. Build it

- **Use real anatomy.** Don't stand in plain blobs for organelles. If a part is missing, build it with at least three to five recognisable pieces and add it to `kit/` so it can be reused.
- **Proteins:** use the ones in the kit. For others, find and draw a published structure:

  ```sh
  node scripts/fetch-protein.mjs --search "protein name"
  node scripts/fetch-protein.mjs 4HHB --preview
  node scripts/fetch-protein.mjs 4HHB --as hemoglobin --view 2
  ```

  Prefer the species in the manuscript. Name the species and PDB ID in the legend. `proteinShape` in `kit/proteins.mjs` draws every protein at one scale.
- **Keep text short.** Put detail in the legend, not in the figure.
- **Size for print.** Check that labels are readable at the journal's column width, often about 85 mm for one column and 170 to 180 mm for two.
- **State the scale.** Give a scale bar, or write "Schematic, not to scale".

## 5. Check and export

1. Run the checks in the main SKILL.md until they pass.
2. Look at the figure at normal size and at four times that size, in light and dark.
3. Compare every label, direction and number with the manuscript once more.
4. Export the light version:

   ```sh
   node scripts/export-pub.mjs path/to/figure-light.html --out path/to/output
   ```

   This writes an SVG and a 300 DPI PNG. Add `--transparent` for slides, or `--video recording.mp4` for a GIF.
5. Hand over the files with a draft legend, the source list, and a plain list of anything simplified, assumed or left out.
