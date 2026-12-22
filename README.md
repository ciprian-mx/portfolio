# The Lab Notebook of Ciprian-Minodor Mitoceanu

My portfolio, in the shape of a lab notebook lying on an ML engineer's desk.
Pick it up, flip through it, unfold the papers that unfold, and poke everything on the desk.

**Live:** https://ciprian-mx.github.io/portfolio/

![The notebook on the desk](public/og.jpg)

## How to read it

- **Turn pages** by scrolling, with the arrow keys, by dragging a page by its edge, or with the arrows at the bottom.
- **Jump to a section** with the cloth bookmarks sticking out of the notebook, or with the dial at the bottom of the screen.
- **Zoom in to read** with the magnifier button (or `Z`). Scroll down the page; at the end of a page, scroll again to carry on.
- **Open the papers.** Letters, leaflets, a gatefold and a folded map open wherever you see the corner mark. Paper models stand up from some pages, and a few pages are small demos (the spy solver actually solves).
- **Everything on the desk is clickable.** There are 24 easter eggs. A hamster is involved.
- On a phone, drag the desk to look around. The notebook shows one page at a time.
- There is a **text version** (button at the bottom right) for screen readers, slow machines and people in a hurry.

## Run it locally

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

Node 20.19+ or 22.12+ (Vite 8).

## Where things live

| Path | What |
| --- | --- |
| `src/data.js` | Contact links, section list (bookmarks and dial), agency websites |
| `src/book/pages.js` | The text and markup of every page, and the text inside every fold |
| `src/book/folds.js` | Papers that open: `letter`, `gate`, `strip`, `lift`, `leaf` and `map` |
| `src/book/origami.js` | Paper models built from flat facets: crane, dart, star, hamster, mountains |
| `src/book/art.js` | Engraved artwork drawn from formulas: rosettes, borders, contour map, crest |
| `src/book/widgets.js` | Interactive bits on the pages: spy solver, call grader, risk gates, postcards… |
| `src/book/notebook.js` | The 3D flipbook: page turning, dragging, bookmarks |
| `src/scene/` | The desk: props, lighting, procedural textures |
| `src/ui/` | HUD and dial, sounds (synthesised, no files), terminal on the laptop, easter eggs |
| `src/styles/` | `base.css` holds the palette and type; then the book, pages, folds and HUD |
| `src/loader/ascii-loader.js` | The ASCII boot screen. Vite inlines it into `index.html`, so it starts before the main bundle arrives; it draws in a Web Worker where the browser allows it |
| `public/` | Resume PDF, photos, website screenshots, social preview |
| `tools/` | Scripts that capture the agency websites, engrave the portrait and render the social preview |

## Updating content

- **Text:** edit `src/book/pages.js` (each page is a template string).
- **Colours and type:** the variables at the top of `src/styles/base.css`.
- **Resume:** replace `public/Resume_Mitoceanu_Ciprian_Minodor.pdf` (keep the name, or update `ME.resume` in `src/data.js`).
- **Website screenshots:** `npm run shots` (or `npm run shots -- evrika` for one site). Uses the Chrome or Edge already installed; needs Python with Pillow for the WebP step.
- **Portrait on the banknote:** `python tools/engrave.py` redraws it from the photo (needs Pillow, NumPy and SciPy).
- **Social preview:** with `npm run dev` running, `npm run og` rewrites `public/og.jpg`.

## Deploying

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
If the source is still **Deploy from a branch**, GitHub also publishes the raw source files on every push, and whichever deployment finishes last wins. When the raw files win, the site is an unstyled page with a giant black shape.

The build uses relative paths (`base: './'`), so it also works from a custom domain or any sub-folder.
If the address changes, update the `og:url`, `og:image`, `twitter:image` and `canonical` URLs in `index.html`.

## Built with

[three.js](https://threejs.org/) (WebGL desk + CSS3D notebook, so the pages are real, selectable HTML) and [Vite](https://vite.dev/).
Type from Fontsource: Bona Nova, Mona Sans and JetBrains Mono.
Everything on the desk is modelled and textured in code, and every rosette and border is a formula; no 3D files, no image textures for the props.

Design inspired by Google AI Studio's "Builder Passport" wrapped page.
