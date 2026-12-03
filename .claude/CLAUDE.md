# Desh portfolio

Static Italian portfolio site (`lang="it"`, package `portfolio-desh`) built with `@minimaz/sitekit`.

## Structure

- `src/pages/`: `index`, `form`, `portfolio`, `linkinbio` (own `linkinbio.css`), `error/` (own `error.css` + `script.ts`), `thesis/<slug>/` (one folder per thesis project, `index.html` + own CSS; served at `/thesis/<slug>/`, images in `src/public/assets/thesis/<project>/`).
- `src/script.ts` imports one module per feature from `src/scripts/` (`header`, `flip-cards`, `scroll-animations`, `back-button`, `form`, `albo-viewer` for the thesis picture-book viewer).
- `minimaz.config.json` maps `scripts` to `dist/scripts/` and everything else to the root. The `<!--security-->` placeholder in pages is replaced at build time with the shared CSP `<meta>` from `output.replace`: edit the CSP there, not in the HTML.
- Fonts (Besley, Figtree) are self-hosted woff2 in `src/public/fonts/`. bootstrap-icons fonts are remapped from `node_modules` via `externals`.
- `src/public/` also holds `robots.txt` (blocks AI crawlers, allows Googlebot/Bingbot), `sitemap.xml` (5 URLs) and `.well-known/security.txt`. Add new pages to the sitemap.

## Contact form

`form.html` + `scripts/form.ts`: 3 s minimum fill time, 5-minute resubmission lock, Lambda URL in eu-south-1.

## Structured data

JSON-LD is present on `index`, `form`, `linkinbio`, `portfolio` and the thesis page (`Book`). Keep it in sync when page content changes.

## Scope

@SCOPE.md
