# Anima Pub

**Biology figures for papers, talks and posters, built on [Anima](https://github.com/Garinmckayl/anima).**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/showcase/icons-dark.png">
  <img src="assets/showcase/icons-light.png" alt="Eighteen icons from the library, including a kidney section, podocyte, glomerulus, black mouse, cochlea, skin block, sensor band, a person drinking, respiratory supercomplex, nephron, osmometer, muscle fibres and a DXA scan">
</picture>

[Anima](https://github.com/Garinmckayl/anima) is a [Claude Code](https://claude.com/claude-code) skill that turns a question about biology into an interactive, sourced figure. Anima Pub keeps all of that and adds what research figures also need: a large icon library, cell and protein drawings, and export to the formats journals and slides use.

It is an independent extension, not an official Anima release.

**[What's new](#whats-new)** · **[Get started](#get-started)** · **[Use the icons](#use-the-icons)** · **[Export a figure](#export-a-figure)** · **[Accuracy](#accuracy-and-limits)** · **[Credits](#credits-and-licence)**

## What's new

| | Original Anima | Anima Pub adds |
|---|---|---|
| **Icons** | None; each figure draws its own parts | 293 drawn icons in one shared style, each in light and dark |
| **People and studies** | – | Adults, teens and children, different body sizes, silhouettes, and study scenes |
| **Cells and proteins** | General shapes, membranes, helices and molecules | Ready-made organelle, kidney, muscle, blood vessel and collagen parts, plus proteins traced from published structures |
| **Outside icons** | – | Search across Bioicons and Reactome, with credits recorded for you |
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

## Get started

You need [Node.js](https://nodejs.org) 20.10 or later. There is nothing else to install for the icons. Exporting also needs Chrome or Chromium, and GIFs need [ffmpeg](https://ffmpeg.org).

```sh
git clone -b pub-extensions https://github.com/stdecker/anima-pub.git
cd anima-pub
node scripts/icons.mjs
```

That writes every icon as an SVG, in light and dark, to `exports/icons/`. Open `exports/icons/index.html` to browse and search them.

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

**Looking for something else?** Search Bioicons and Reactome, then download a result. Its author, licence and source are saved in `assets/icon-credits.json`.

```sh
node scripts/fetch-icon.mjs kidney --list
node scripts/fetch-icon.mjs kidney --pick 1 --as organs/my-kidney
```

`node scripts/pick-icons.mjs` opens a page where you choose between versions of the same icon. Later searches are then ranked by what you tend to pick.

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
| [`scripts/`](scripts) | Build, search, export and checking tools |
| [`SKILL.md`](SKILL.md) | The instructions Claude follows to make a figure |

## Accuracy and limits

- **Every number needs a source.** Anima's rule stays: a figure cites its numbers, with species and conditions, and leaves out what can't be verified.
- **Icons are illustrations.** They are drawn to be recognisable and are not to scale. Check that one fits your system before you publish it. Simplified ones are titled "(schematic)".
- **Some parts are simpler than others.** A few of the larger cell drawings in `kit/` are still plain diagrams.
- **Not medical advice.** These figures are for teaching and communication, not diagnosis or treatment.

## Credits and licence

Anima was created by [Natnael Getenew](https://github.com/Garinmckayl) and contributors. If you find this useful, please [star the original](https://github.com/Garinmckayl/anima) or [support it](https://pledgeswarm.com/p/anima-00f5).

The code is under the [MIT licence](LICENSE). Icons in `assets/icons/` keep their own licences (CC0 or CC BY). If you use a CC BY icon, credit its author as listed in [`assets/icon-credits.json`](assets/icon-credits.json).
