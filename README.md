# Vanshika Manghani — Product Designer

A responsive, single-document portfolio built with HTML, CSS and vanilla JavaScript. Home, Experience and the complete Soulo case study are in-page views controlled by the URL hash.

## Preview

Open this folder in VS Code and start **Live Server** from `index.html`. `portfolioV.html` (the old address) forwards to it. The site uses relative paths and locally stored fonts, so the portfolio works without a network connection.

1. Install the **Live Server** extension (Ritwick Dey) in VS Code.
2. `File → Open Folder…` and choose this folder.
3. Right-click `index.html` → **Open with Live Server** (or click **Go Live** in the status bar).

Routes:

- `#top` — homepage
- `#experience` — experience timeline
- `#soulo` — full Soulo case study

## Project files

- `index.html` — all three views and navigation (`portfolioV.html` redirects here for old links)
- `index.html` — redirects to the portfolio page for default local-server launches
- `assets/css/main.css` — shared design system, homepage and experience styles
- `assets/css/soulo.css` — scoped Soulo case-study styles
- `assets/js/navigation.js` — hash routing, history and mobile navigation
- `assets/js/animations.js` — scroll progress, reveals and reduced-motion handling
- `assets/js/main.js` — India local time in the hero, footer year, desktop cursor follower
- `assets/fonts/` — Archivo Black, Space Grotesk, DM Sans, Caveat (woff2); `fonts/soulo/` holds Lora + Poppins extracted from the original case study
- `assets/images/soulo/` — 18 extracted case-study visuals
- `assets/images/profile/` — portrait cut-out used in the About section
- `assets/resume/Vanshika_Manghani_CV.pdf` — downloadable CV

Each project card links to its own case-study folder: `engineering-case-study/`, `synops-case-study/` and `brand-case-study/` (Soulo is an in-page view).

## Portrait

The portrait sits in the About section as a cut-out with a transparent background: `assets/images/profile/vanshika-cutout.webp` (900px square). It is placed straight on the page (no frame), with the spinning badge and the "that's me!" note around it; styles are under `.about__portrait` in `main.css`. To replace it, export a new square image with a transparent background under the same name.

## Layout rules (to keep text from clipping)

- Every section's content sits inside `.container`; only backgrounds run edge to edge. Change the gutter or max width once, in `--page-gutter` / `--content-max` in `main.css`.
- Large display headings are sized in `cqi` (a percentage of their own container) from measured word widths, so the longest word always fits. If you change heading copy, keep the longest line within roughly the same length, or lower the `cqi` value next to that heading's comment.
- Headline reveal animations end with a negative `clip-path` inset, so letters are never cropped. With JavaScript disabled or `prefers-reduced-motion` on, everything is visible immediately.
- There is no `overflow-x: hidden` on the page. Clipping is limited to decorative wrappers (marquee, card artwork, Soulo cover orbs).
