# Anima Pub

**Biology figures for papers, talks and posters, built on [Anima](https://github.com/Garinmckayl/anima).**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/icons-dark.png">
  <img src="assets/showcase/icons-light.png" alt="Eighteen icons from the library, including a kidney section, podocyte, glomerulus, black mouse, cochlea, skin block, sensor band, a person drinking, respiratory supercomplex, nephron, osmometer, muscle fibres and a DXA scan">
</picture>

[Anima](https://github.com/Garinmckayl/anima) is a [Claude Code](https://claude.com/claude-code) skill that turns a question about biology into an interactive, sourced figure. Anima Pub keeps all of that and adds what research figures also need: a large icon library, cell and protein drawings, and export to the formats journals and slides use.

It is an independent extension, not an official Anima release.

**[What's new](#whats-new)** · **[Get started](#get-started)** · **[Start from a manuscript](#start-from-a-manuscript)** · **[Use the icons](#use-the-icons)** · **[Draw a protein](#draw-a-protein-from-its-pdb-id)** · **[Outside sources](#outside-sources)** · **[Export a figure](#export-a-figure)** · **[Accuracy](#accuracy-and-limits)** · **[Credits](#credits-and-licence)**

## What's new

| | Original Anima | Anima Pub adds |
|---|---|---|
| **Icons** | None; each figure draws its own parts | 295 drawn icons in one shared style, each in light and dark |
| **People and studies** | – | Adults, teens and children, different body sizes, silhouettes, and study scenes |
| **Cells and proteins** | General shapes, membranes, helices and molecules | Ready-made organelle, kidney, muscle, blood vessel and collagen parts, plus proteins traced from published structures |
| **Any published structure** | – | Give it a PDB ID and it draws the protein, at the same scale as the rest. Without one, a UniProt accession draws AlphaFold's predicted model |
| **Any small molecule** | – | Give it a name or PubChem CID and it is drawn as a skeletal formula like the built-in ones |
| **Your manuscript** | – | Claude reads your draft, suggests a figure plan, then builds it once you approve |
| **Outside icons** | – | Search across Bioicons, Health Icons, Reactome and Servier, import NIH BioArt files, with credits recorded for you. Other names count: "PMN" finds neutrophil |
| **Pathways** | – | Find a WikiPathways diagram and keep it as a reference to trace |
| **Output** | Interactive web pages, plus SVG from `.ani` files | SVG and 300 DPI PNG from one command, plus GIFs from a recording |
| **Everything else** | Interactive figures, sourcing rules, checks, `.ani` format | Kept as they are |

### Organs, cells and proteins

Healthy and diseased kidney, every nephron segment, the filtration barrier, muscle, mitochondria, islets, skin and more.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/cells-dark.png">
  <img src="assets/showcase/cells-light.png" alt="Fibrotic kidney, altered filtration barrier, tubule segments, sarcomere, pancreatic islet, swelling cell, complex I, ATP synthase, collagen IV, rough ER, thick ascending limb cell and skin capillaries">
</picture>

### People and human studies

Everyone shares the same proportions, so figures look like one set. The wearable sensor is a generic, screenless band and does not show a real product.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/people-dark.png">
  <img src="assets/showcase/people-light.png" alt="A woman, an older man, a person with obesity, a teenager, a boy, a silhouette, and study scenes: weighing, infusion, sauna, breathing mask, blood draw and recruitment">
</picture>

### Lab work

Instruments, assays, samples and animals. The default mouse is black, like C57BL/6; white and brown coats are included.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/lab-dark.png">
  <img src="assets/showcase/lab-light.png" alt="Microscope, well plate, centrifuge, western blot, mass spectrometer, pipette, respirometer, brown mouse, metabolic cage, urine dipstick, hematocrit tubes and spectrometer">
</picture>

### Proteins at true relative size

The respiratory chain is traced from Protein Data Bank structures [8PW6](https://www.rcsb.org/structure/8PW6), [1ZOY](https://www.rcsb.org/structure/1ZOY), [8H9S](https://www.rcsb.org/structure/8H9S) and [1HRC](https://www.rcsb.org/structure/1HRC). All the proteins share one scale with the membrane, so their sizes can be compared. The structures come from more than one species.

![Respiratory chain in the inner mitochondrial membrane: complexes I to IV, coenzyme Q, cytochrome c and ATP synthase, with electron and proton paths](assets/showcase/respiratory-chain.png)

### Any protein from the Protein Data Bank

These were drawn straight from their PDB IDs. [See how](#draw-a-protein-from-its-pdb-id).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/fetched-proteins-dark.png">
  <img src="assets/showcase/fetched-proteins-light.png" alt="Aquaporin-2 in a membrane, hemoglobin, an IgG2a antibody and the GroEL-GroES complex, each coloured by chain">
</picture>

## Get started

You need [Node.js](https://nodejs.org) 20.10 or later. There is nothing else to install for the icons. Exporting also needs Chrome or Chromium, and GIFs need [ffmpeg](https://ffmpeg.org).

```sh
git clone -b pub-extensions https://github.com/stdecker/anima-pub.git
cd anima-pub
node scripts/icons.mjs
```

That writes every icon as an SVG, in light and dark, to `exports/icons/`. Open `exports/icons/index.html` to browse and search them.

### As a Claude Code skill

Like [Anima](https://github.com/Garinmckayl/anima), Anima Pub is a skill: [`SKILL.md`](SKILL.md) is its entry point. To use it from any project, clone it into your skills folder. It replaces Anima if you have it, since Anima Pub includes everything Anima does.

```sh
git clone -b pub-extensions https://github.com/stdecker/anima-pub.git ~/.claude/skills/anima
```

On Windows: `git clone -b pub-extensions https://github.com/stdecker/anima-pub.git "$HOME\.claude\skills\anima"`. Update with `git pull` in that folder.

### Or as a Claude Code plugin

If you prefer plugins, the same repository is also a plugin. It holds the same skill, split into four parts that Claude picks from: `anima` (figures), `pub-figure` (a figure from a manuscript), `pub-icons` (find, build, check and add icons) and `pub-sources` (PubChem, PDB, UniProt, AlphaFold DB, WikiPathways).

```text
/plugin marketplace add stdecker/anima-pub#pub-extensions
/plugin install anima-pub@anima-pub
```

Use the skill or the plugin, not both. Either way, output goes to your project folder.

### With Claude Code

Open this folder in Claude Code and describe the figure. Name the icons or parts you want to reuse:

```text
Follow SKILL.md to make a figure of how the kidney responds to dehydration. Use the icons in
kit/icons, cite every number, and give me a light version I can export for a paper.
```

```text
Make a study timeline: recruitment, consent, group allocation, a sauna session and a blood draw.
Use the icons in kit/icons and keep text to a minimum.
```

### Start from a manuscript

Give Claude your draft (Word, PDF, Markdown or LaTeX) and ask for a figure:

```text
Follow skills/pub-figure/SKILL.md to make a figure from my-manuscript.docx for a two-column journal.
```

Claude reads the draft and replies with a plan: the main message, the facts it would show, anything unclear, and which icons and parts it would use. It draws only after you approve the plan. Your own results are used as written, and other numbers need a published source.

The instructions tell Claude to keep your manuscript out of literature searches and public commits. Claude itself does read the text, so check that your lab and journal allow that. Always compare the finished figure with your manuscript before you submit it.

## Use the icons

**In PowerPoint or Illustrator:** drag in an SVG from `exports/icons/`. The icons avoid SVG filters and masks, which often break on import.

**In code:** place an icon by name.

```js
import { icon, iconSvg, ICONS } from './kit/icons/index.mjs';

const kidney = icon('kidney', { x: 40, y: 40, size: 160, theme: 'light' });
kidney.svg;            // SVG markup to put in your figure
kidney.anchors.right;  // a point to attach an arrow or label to

iconSvg('podocyte', { theme: 'dark' });  // one complete SVG file, as text
ICONS.map((i) => i.id);                  // every name
```

**Looking for something else?** Search Bioicons, Health Icons, Reactome and Servier Medical Art, then download a result. Its author, licence and source are saved in `assets/icon-credits.json`. See [Outside sources](#outside-sources) for each library's licence.

```sh
node scripts/fetch-icon.mjs kidney --list
node scripts/fetch-icon.mjs kidney --pick 1 --as organs/my-kidney
node scripts/find-icon.mjs PMN        # offline: this library and the saved lists, with other names
```

`node scripts/pick-icons.mjs` opens a page where you choose between versions of the same icon. Later searches are then ranked by what you tend to pick.

## Draw a protein from its PDB ID

```sh
node scripts/fetch-protein.mjs --search "aquaporin 2"      # find an ID
node scripts/fetch-protein.mjs 4HHB --preview              # compare six views
node scripts/fetch-protein.mjs 4HHB --as hemoglobin --view 2
```

The last command saves a light and a dark SVG to `exports/proteins/` and prints the citation. The protein also joins the icon library, so `icon('hemoglobin')` works in figures. Hemoglobin and aquaporin-2 are already included.

You can also start from a UniProt accession or a gene. It lists the PDB structures; if there are none, or you add `--alphafold`, it draws the AlphaFold predicted model instead:

```sh
node scripts/fetch-protein.mjs P41181                                # names, membrane regions and PDB IDs
node scripts/fetch-protein.mjs --gene AQP2 --organism "Homo sapiens"
node scripts/fetch-protein.mjs P41181 --alphafold --as aqp2-model
```

A predicted model says so in its title and source. Residues AlphaFold is unsure of (pLDDT below 50) are left out, and the model is placed in the membrane from UniProt's transmembrane regions.

- **Scale:** every protein is drawn to one scale. To compare sizes in a figure, use `proteinShape` from `kit/proteins.mjs`. `icon()` resizes each one to fit.
- **Colour:** each chain gets its own shade, and copies of the same protein share a colour. `--color` and `--color-by` change this.
- **Angle:** `--turn`, `--tilt` and `--roll` adjust the view in degrees.
- **Membrane proteins:** when the [OPM database](https://opm.phar.umich.edu) has the protein, it is drawn upright at its calculated position in the membrane.
- **Not drawn:** bound drugs, lipids, ions, water and sugars. Surfaces are smoothed, so don't use them to show fine structural detail.

## Outside sources

These commands look things up in public databases and libraries. Your search words, names or IDs are sent to the service named; nothing else is. Bioicons, Health Icons and WikiPathways publish whole lists, which are downloaded and searched on your computer. Look-ups are kept in `assets/` cache files that git ignores, so later searches also work offline.

| Source | Command | Licence and credit |
|---|---|---|
| [PubChem](https://pubchem.ncbi.nlm.nih.gov) | `node scripts/fetch-molecule.mjs caffeine` | Free to use. Cite the CID. Saved in `assets/molecules/` |
| [AlphaFold DB](https://alphafold.ebi.ac.uk) and [UniProt](https://www.uniprot.org) | `node scripts/fetch-protein.mjs P41181 --alphafold` | Models are CC BY 4.0: cite the entry and the AlphaFold papers (printed for you). UniProt is CC BY 4.0 |
| [Bioicons](https://bioicons.com) | `node scripts/fetch-icon.mjs kidney --list` | Per icon: mostly CC0 or CC BY, a few CC BY-SA, MIT or BSD. Credit the author unless CC0 |
| [Health Icons](https://healthicons.org) | same search | CC0, no credit needed |
| [Reactome](https://reactome.org) | same search | CC BY 4.0. Credit Reactome |
| [Servier Medical Art](https://smart.servier.com) | same search | CC BY 4.0. Credit "Servier Medical Art". PNG images, so they don't stay sharp when enlarged |
| [NIH BioArt](https://bioart.niaid.nih.gov) | Download the file from its page, then `node scripts/fetch-icon.mjs --file horse.svg --url https://bioart.niaid.nih.gov/bioart/600 --as animals/horse` | Mostly public domain. The licence is read from the entry's page. Credit line: "Illustration from NIAID NIH BioArt Source" |
| [WikiPathways](https://www.wikipathways.org) | `node scripts/fetch-pathway.mjs glycolysis`, then `node scripts/fetch-pathway.mjs WP534` | CC0. Saved to `tracing/pathways/` (ignored by git) to trace from |
| [Cell Ontology, Uberon, ChEBI](https://www.ebi.ac.uk/ols4) | Used by the icon search for other names | Synonyms only. Kept in `assets/.ontology-cache.json` |

The author, licence and source of every imported icon go into `assets/icon-credits.json`. Before you publish, check the licence of every outside icon you use and give the credit it asks for.

## Export a figure

```sh
node scripts/export-pub.mjs examples/crispr-cas9/crispr-cas9-light.html
```

This writes an SVG and a 300 DPI PNG to `exports/`. Useful options:

| Option | What it does |
|---|---|
| `--dpi 600` | Changes the PNG resolution |
| `--transparent` | Leaves the background clear, for slides |
| `--video demo.mp4` | Also makes a GIF from a recording |
| `--out my-folder` | Saves somewhere else |

## What comes from Anima

The interactive figures, the isometric drawing kit, the sourcing rules and the [`.ani` document format](ani/README.md) are the original project's work. The eight example figures are in [`examples/`](examples) and run live on the original site:

[Dopamine receptors](https://anilogy.gg/examples/dopamine-receptors/dopamine-receptors.html) · [Stimulants at the transporter](https://anilogy.gg/examples/stimulants-dat/stimulants-dat.html) · [Reward and addiction](https://anilogy.gg/examples/reward-addiction/reward-addiction.html) · [Semaglutide and GLP-1](https://anilogy.gg/examples/semaglutide-glp1/semaglutide-glp1.html) · [Estrogen and aggression](https://anilogy.gg/examples/estrogen-aggression/estrogen-aggression.html) · [A myelinated neuron](https://anilogy.gg/examples/neuron/neuron.html) · [Sunflower seedling](https://anilogy.gg/examples/sunflower-bend/sunflower-bend.html) · [CRISPR-Cas9](https://anilogy.gg/examples/crispr-cas9/crispr-cas9.html)

## Where things are

| Folder | Contents |
|---|---|
| [`kit/icons/`](kit/icons) | The icon library |
| [`kit/`](kit) | Anima's drawing kit, plus the added cell, organ and protein parts ([full list](kit/organelles.mjs)) |
| [`assets/icons/`](assets/icons) | Icons downloaded from open libraries |
| [`assets/molecules/`](assets/molecules) | Molecules added from PubChem, with CID and source |
| [`scripts/`](scripts) | Build, search, export and checking tools |
| [`SKILL.md`](SKILL.md) | The instructions Claude follows to make a figure |
| [`skills/pub-figure/`](skills/pub-figure/SKILL.md) | Extra instructions for making a figure from a manuscript |

## Accuracy and limits

- **Every number needs a source.** Anima's rule stays: a figure cites its numbers, with species and conditions, and leaves out what can't be verified.
- **Icons are illustrations.** They are drawn to be recognisable and are not to scale. Check that one fits your system before you publish it. Simplified ones are titled "(schematic)".
- **Some parts are simpler than others.** A few of the larger cell drawings in `kit/` are still plain diagrams.
- **Not medical advice.** These figures are for teaching and communication, not diagnosis or treatment.

## Credits and licence

Anima was created by [Natnael Getenew](https://github.com/Garinmckayl) and contributors. If you find this useful, please [star the original](https://github.com/Garinmckayl/anima) or [support it](https://pledgeswarm.com/p/anima-00f5).

The code is under the [MIT licence](LICENSE). Protein drawings are made from [Protein Data Bank](https://www.rcsb.org) entries, and membrane positions come from [OPM](https://opm.phar.umich.edu); please cite the entry you use. Icons in `assets/icons/` keep their own licences (CC0, public domain or CC BY). If you use a CC BY icon, credit its author as listed in [`assets/icon-credits.json`](assets/icon-credits.json). Predicted models come from [AlphaFold DB](https://alphafold.ebi.ac.uk) (CC BY 4.0) and molecules from [PubChem](https://pubchem.ncbi.nlm.nih.gov).
