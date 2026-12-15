# innerfield.com

Splash page, served by GitHub Pages from this branch.

- `index.html`, `main.js`, `assets/`: the deployed site. `main.js` is a build output; edit `src/main.js` instead.
- `src/main.js`: the source (three.js scene: head, extruded blocks, background, symbols, lightning).
- Build: `npm install && npm run build`

Assets:
- `head.webp`: the head image (colour + alpha)
- `head-depth.webp`: 12-bit depth map (R = high byte, G = low bits), half resolution
- `head-crack.webp`: R = crack lines, G = brightness around each crack, B = distance in from the outline
- `head-fallback.webp`: static image shown while loading or without WebGL
- `og.jpg`: link-preview image

## /consulting

`consulting/index.html` is the consulting page (served at innerfield.com/consulting/): a pavilion on an alien planet with three stops, Fountainhead, Forge and Reliquary. It is a single self-contained HTML file, no build step.

- `consulting/assets/`: scene images (lossy WebP; lossless masters are kept outside the repo), logos, and `og.jpg` for link previews.
- "Back to Home" on the last stop links to `/` (the `HOME` constant in the script).
- Useful URL options for testing: `#forge` / `#reliquary` to start at a stop, `?t=7&freeze` to pin scene time.

## /projects

`projects/index.html` is the projects page (served at innerfield.com/projects/): a gem mine seen through a carved archway, with a chest locked by a key hung on the left pillar. Taking the key to the chest opens it, and the loot screen ("Artificer's Cache") lists the projects with links to their sites, alongside some joke items. No build step.

- `projects/mine.js`, `mine.css`: the scene (cavern, archway halves, falls, lights, chest, key and its glow).
- `projects/loot.js`, `loot.css`: the loot dialog builder (`LootBox.open(spec)`), drawn from cut-out frame pieces at any size.
- `projects/loot-content.js`: what the chest holds. Add a project by adding an item with `rarity: 'artifact'`, `bound: true` and `visit: { href }`, plus its icon in `projects/assets/loot/`.
- `projects/assets/`: scene images and loot pieces (lossy WebP; lossless masters and the scripts that cut them are kept outside the repo).
- "Back to Home" links to `/`.

## /excelauditor

`excelauditor/index.html` is the page for Gil’s Excel Auditor (served at innerfield.com/excelauditor/): a one-page site drawn as an Excel workbook, with an animated precedent trace in the hero. It is a single self-contained HTML file, no build step.

- `excelauditor/Auditor.xlam`: the add-in the Download buttons link to. Replace this file to publish a new version, and update the version and date on the page.
- `excelauditor/icons/`: Excel version icons and the Windows and Mac icons.
- `excelauditor/img/head.png`: the head icon on the “Return to innerfield.com” button.
- `excelauditor/screenshots/`: the Settings screenshot goes here as `settings.png` (see the README in that folder).
