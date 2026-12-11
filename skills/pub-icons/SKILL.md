---
name: pub-icons
description: Find, build, check and add icons in the Anima Pub library (organs, cells, body systems, people, study scenes, lab methods, proteins), and test them in PowerPoint. Use when someone wants a biology icon, an icon sheet, icons for slides or a figure, or wants to add an icon from Bioicons, Health Icons, Reactome, Servier Medical Art or NIH BioArt.
---

# Icons

The repository is the folder two levels above this file. Run every command from there.

## Find an icon

```sh
node scripts/find-icon.mjs neutrophil      # this library, with other names: "PMN" and "granulocyte" also find it
```

Every icon is also listed, with its title and tags, by `ICONS` in `kit/icons/index.mjs`.

## Build the icons

```sh
node scripts/icons.mjs --check                       # tests every icon; must end with 0 problems
node scripts/icons.mjs --out "<project>/icons"        # every icon as SVG, light and dark, plus a searchable index.html
```

Give the person the path to `index.html` so they can browse.

## Check icons by eye

Before calling an icon done, look at it large and small, on light and dark:

```sh
node scripts/contact-sheet.mjs --dir "<project>/icons" --out "<project>/sheet.html" --png kidney podocyte
```

This shows each icon at 250 px and 100 px on light and dark, and with `--png` saves a screenshot (Chrome or Edge). Read the PNG and look critically: anatomy, outlines, legibility at 100 px, dark mode.

On Windows with PowerPoint, also check the icons survive import:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\ppt-test.ps1 -Ids kidney,podocyte -Dir "<project>\icons" -Out "<project>\ppt-test"
```

It saves a light and a dark slide as PNGs plus the deck. Read both PNGs.

## Use icons

- **Slides or Illustrator:** drag in an SVG from the built folder.
- **Code:** `icon('kidney', { x, y, size, theme })` from `kit/icons/index.mjs` returns the SVG and anchor points for arrows and labels; `iconSvg(id, { theme })` returns a whole SVG file.

## Add an icon from an open library

```sh
node scripts/fetch-icon.mjs kidney --list
node scripts/fetch-icon.mjs kidney --pick 1 --as organs/my-kidney
```

- The search words are sent to Bioicons, Health Icons, Reactome and Servier Medical Art. Search only general science terms. Never search with confidential names, unpublished results or anything the person has not cleared for outside services.
- The author, licence and source are saved in `assets/icon-credits.json`. Tell the person the credit line for any CC BY icon (Servier Medical Art needs one) and never remove credits.
- NIH BioArt has no search: the person downloads the file from its page, then `node scripts/fetch-icon.mjs --file <file.svg> --url <BioArt page URL> --as <group/name>`.

## Draw a new icon in house style

Read `kit/icons/soft.mjs` and two or three drawings in `kit/icons/soft-*.mjs` near the new subject first. Then keep these rules:

- Soft shading with the light from the upper left; thin outlines in a darker shade of each fill.
- No SVG filters and no masks, so icons work in PowerPoint. Clip paths are fine.
- People, arms and hands come from `soft-human.mjs` and `soft-profile.mjs`, so everyone looks like one set.
- Readable at about 100 px. No text, numbers or readings in the drawing unless the person supplies them.
- Correct biology: simplified is fine, wrong is not.
- Every gradient and clip id is unique across the whole library: give each module its own prefix.
- Keep existing icon names; register a new one in `kit/icons/index.mjs`.

Then run the check, build, contact sheet and PowerPoint test above, and tell the person what is simplified.
