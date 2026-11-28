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
