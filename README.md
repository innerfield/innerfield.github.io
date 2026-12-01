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
