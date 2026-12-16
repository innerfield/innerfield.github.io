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

`excelauditor/index.html` is the page for Gil’s Excel Auditor (served at innerfield.com/excelauditor/): a one-page site drawn as an Excel workbook, with an animated precedent trace in the hero and the Settings dialog drawn in HTML. It is a single self-contained HTML file, no build step.

- The page’s canonical address is https://excelauditor.innerfield.com/ (set in its `<head>`), so the copy at innerfield.com/excelauditor/ points search engines there. `excelauditor/robots.txt` and `excelauditor/sitemap.xml` are for that subdomain, whose web root is this folder. Update the sitemap’s `lastmod` date when the page changes.
- `excelauditor/Auditor.xlam`: the add-in the Download buttons link to. Replace this file to publish a new version, and update the version and date on the page.
- `excelauditor/img/`: the Excel version icons, the Windows and Mac icons, and the head icon on the “Return to innerfield.com” button. It isn’t called `icons/` because Apache’s default setup reserves `/icons/` for its own images, which hid the folder on excelauditor.innerfield.com.

## /yalla

`yalla/index.html` is Yalla Type, a Hebrew typing tutor (served at innerfield.com/yalla/ and, through a proxy rule, at yalla.innerfield.com). It is a single self-contained HTML file with vanilla JS and no build step; the only external request is Google Fonts.

- Progress is saved in the browser's local storage (key `ivritkeys.v1`, kept from an earlier name so existing progress survives). Local storage is per origin, so progress on innerfield.com/yalla/ and on yalla.innerfield.com is separate; the Save and Load buttons on the home screen move it between them.
- Hebrew content (vocabulary, sentences, lesson text) lives in the `DECK_RAW`, `BANK_RAW`, `QS`, `XS`, `APOS` and `NUMS` constants in the script.
