# Lab Notebook · Ciprian-Minodor Mitoceanu

My portfolio, in the shape of a lab notebook lying on an ML engineer's desk.
Pick it up, flip through it, unfold the pages that unfold, and poke everything on the desk.

**Live:** https://ciprian-mx.github.io/portfolio/

![The notebook on the desk](public/og.jpg)

## How to read it

- **Turn pages** by scrolling, with the arrow keys, by dragging a page by its edge, or with the arrows at the bottom.
- **Jump to a section** with the coloured bookmark tabs sticking out of the notebook.
- **Zoom in to read** with the magnifier button (or `Z`). Scroll down the page; at the end of a page, scroll again to carry on.
- Some pages **fold out**, some things **pop up**, and a few of them are small demos (the spy solver actually solves).
- **Everything on the desk is clickable.** There are 20 easter eggs. A hamster is involved.
- On a phone, drag the desk to look around. The notebook shows one page at a time.
- There is a **plain-text version** (bottom-right button) for screen readers, slow machines and people in a hurry.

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
| `src/data.js` | Contact links, section list (bookmark tabs), agency websites |
| `src/book/pages.js` | The text and markup of every page |
| `src/book/widgets.js` | Interactive bits on the pages: spy solver, call grader, risk gate, penalty, postcards… |
| `src/book/notebook.js` | The 3D flipbook: page turning, dragging, fold-out flaps, bookmark tabs |
| `src/scene/` | The desk: props, lighting, procedural textures |
| `src/ui/` | HUD, sounds (synthesised, no files), terminal on the laptop, easter eggs |
| `src/styles/` | Page, HUD and book styles |
| `src/loader/ascii-loader.js` | The ASCII boot screen. Vite inlines it into `index.html`, so it starts before the main bundle arrives; it draws in a Web Worker where the browser allows it |
| `public/` | Resume PDF, photos, website screenshots, social preview |
| `tools/` | Scripts that capture the agency websites and render the social preview |

## Updating content

- **Text:** edit `src/book/pages.js` (each page is a template string).
- **Resume:** replace `public/Resume_Mitoceanu_Ciprian_Minodor.pdf` (keep the name, or update `ME.resume` in `src/data.js`).
- **Website screenshots:** `npm run shots` (or `npm run shots -- evrika` for one site). Uses the Chrome or Edge already installed; needs Python with Pillow for the WebP step.
- **Social preview:** with `npm run dev` running, `npm run og` rewrites `public/og.jpg`.

## Deploying

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
If the live site shows an unstyled page with a giant black shape, the source is still **Deploy from a branch**: Pages is serving the raw source files instead of the build.

The build uses relative paths (`base: './'`), so it also works from a custom domain or any sub-folder.
If the address changes, update the `og:url`, `og:image`, `twitter:image` and `canonical` URLs in `index.html`.

## Built with

[three.js](https://threejs.org/) (WebGL desk + CSS3D notebook, so the pages are real, selectable HTML),
[Rough.js](https://roughjs.com/) for the hand-drawn bits, [Vite](https://vite.dev/),
and fonts from Fontsource: Anton, Instrument Serif, Space Grotesk, JetBrains Mono, Caveat.
Everything on the desk is modelled and textured in code; no 3D files, no image textures for the props.

Design inspired by Google AI Studio's "Builder Passport" wrapped page.
