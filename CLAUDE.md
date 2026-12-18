# Selvadentro main site — working notes

Bilingual marketing site for Selvadentro, a private residential land
development in Tulum, Quintana Roo. Spanish lives at `/`, English under
`/en`. Vite + React 18 + TypeScript, Tailwind, deployed on Netlify.

## Deploy convention

**"Push" means live.** Develop on a branch, then merge into `main` and push —
Netlify's Git integration deploys `main` automatically. Don't leave finished
work sitting on a feature branch waiting for someone to merge it.

## Build pipeline (`npm run build`)

The site is a **prerendered** SPA: every route ships complete static HTML so
search engines and AI crawlers (GPTBot, ClaudeBot, PerplexityBot don't execute
JavaScript) get real content, not an empty shell.

```
node scripts/build-content.mjs   markdown collections → src/generated/content.ts
vite build                       client bundle
vite build --ssr …               → dist-ssr/entry-server.js
node scripts/prerender.mjs       React server-render per route + per-page <head>;
                                 emits sitemap.xml, llms.txt, llms-full.txt,
                                 pricing.md, 404.html
node scripts/check-static.mjs    BUILD GATE — fails the deploy if any URL
                                 breaks the SEO contract
```

`npm run typecheck` runs the content build first (the generated module is
gitignored, so it must exist before `tsc`).

Optional: `node scripts/smoke-hydration.mjs` after a build — loads key routes
in headless Chromium and fails on hydration mismatches or console errors.
`node scripts/optimize-images.mjs` is a one-off (outputs are committed).

## Where things live

| Concern | File |
|---|---|
| Site constants, pricing, authors, geo | `src/seo/site.ts` |
| **Route + SEO registry (single source of truth)** | `src/seo/meta.ts` |
| Per-page `<head>` string generation | `src/seo/head.ts` |
| JSON-LD `@graph` builders | `src/seo/schema.ts` |
| Route table → components | `src/routes/AppRoutes.tsx` |
| Landing pages | `src/pages/*Page.tsx` |
| Shared chrome for subpages | `src/components/PageLayout.tsx` |
| Design system (display type, surfaces, tables) | `src/index.css` |
| Subpage hero band | `src/components/PageHero.tsx` |
| Article header (blog · guide · glossary) | `src/components/ArticleHero.tsx` |
| Homepage sections | `src/components/sections/` |
| Shared copy (chrome, homepage FAQ, testimonials) | `src/i18n/translations.ts` |
| Cenote/amenity data (map + pages + schema) | `src/data/masterplan.ts` |
| Extended FAQ (page + FAQPage schema) | `src/data/faq.ts` |

Adding a static page = add its ES **and** EN entries to `src/seo/meta.ts`
(with the explicit `altPath` pairing — slugs are localized, never a mechanical
`/en` prefix swap), register the component in `AppRoutes.tsx`, and add it to
the footer nav in `Footer.tsx` (that footer is the crawl path; without a link
the page is an orphan). Routing, prerendering, sitemap, hreflang and the
language switcher all follow from the registry.

## Markdown content collections

```
content/blog/{es,en}/<slug>.md      → /blog/…      · /en/blog/…
content/learn/{es,en}/<slug>.md     → /guia/…      · /en/guide/…     (buyer Q&A)
content/glossary/{es,en}/<slug>.md  → /glosario/…  · /en/glossary/…  (+ `term:`)
```

`content/legal/<slug>.md` → `/<slug>/` holds the owner's privacy policy and
terms (English only, no frontmatter, published verbatim — format, never edit
the text). Their head metadata is `LEGAL_PAGES` in `src/seo/meta.ts`. They
are the only routes with a trailing slash (Google Ads checks those exact
URLs). No static layout makes Netlify answer both `/x/` and `/x` with a 200,
so prerender writes them to `dist/_rewrite/<slug>/index.html` and a forced
200 rewrite per page in `netlify.toml` serves both forms; the build gate
fails if a rule is missing.

`content/blog/README.md` documents the frontmatter for editors. Rules the
build enforces: description ≤160 chars, `translationKey` joins the ES/EN pair,
author is `juan-camara` or `omar-curi`, and the body must open with a plain
paragraph — that first paragraph is extracted as the answer/definition and
emitted as FAQPage / DefinedTerm structured data.

## Design system

The look is refined editorial luxury inside the approved brand (manual
"Elementos Branding 2024"). One deliberate distinction runs through it:
**commercial and place pages are photographic, editorial pages are purely
typographic.** Don't blur that line — it is what keeps 122 pages from
looking like one template.

**Type:** Cardo Bold for titles, Lexend for text, menus, buttons and forms.
Both are self-hosted woff2 in `public/fonts/` (latin subset, only the faces
in use: Cardo 700 + 400 italic for quotations, Lexend 400/500/600), declared
in `src/index.css` — no Google Fonts request. A new weight needs its woff2
and an `@font-face`; otherwise the browser synthesises it.

**Colour:** the manual's digital palette is `brand-verde` #465241,
`brand-olivo` #65713F, `brand-terracota` #CF8543, `brand-arena` #D9B37E
(`brand-oro` is the historical name of the arena accent; `brand-verde-osc`
#2B3328 is a deep shade of the verde for dark bands). Terracota and arena are
accents and never small text on a light ground (they measure 2.6:1 and 1.7:1
on crema): arena is the accent on dark grounds, terracota is for rules,
underlines, bullets and keylines on light ones, and small labels on light
grounds use verde or olivo.

Component classes live in `src/index.css`; use them instead of re-rolling
the utility strings:

| Class | Use |
|---|---|
| `.display-xl` / `.display-lg` | Fluid page and article H1s |
| `.h2-section` | Every section H2 on a landing page |
| `.eyebrow` + `.rule-oro` | Section label and its hairline |
| `.hero-veil` | Scrim over a hero photograph |
| `.hero-editorial` | Radial bloom for a hero with no photograph |
| `.grain` | Barely-there noise over a dark band (needs a positioned parent) |
| `.card-premium` | Clickable card (hover lift + gold keyline) |
| `.panel-premium` | Read-only panel — sticky TOC, callout (no hover) |
| `.table-shell` + `.table-premium` | Every data table |
| `.prose-answer` / `.prose-definition` | First paragraph of a guide / glossary body |

Hero crops live in `public/hero/` and are generated by
`scripts/optimize-images.mjs`, which normalises every crop toward one
luminance so a single scrim serves all of them. Which pages get one is
`HERO_IMAGES` in `src/seo/meta.ts` (keyed by registry `key`, so both
languages of a pair share the crop); `head.ts` preloads it as the LCP
element.

Long-form copy sits on a reading measure (`max-w-prose mx-auto`), centred
in its section rather than hugging the left edge of a wide container. Data
tables that need more room than the measure bleed past it with
`lg:-mx-24 xl:-mx-32`.

## Conventions that matter

- **Header nav is fixed** (Proyecto · Suspiro · Masterplan▾ · Inversión ·
  Testimonios · JJF Creando · Propietarios · Ver disponibilidad). Don't add
  items; put discovery links in the footer. "Propietarios" (owner-requested,
  Dec 2026) is a keyline pill to the owners' portal login
  (`ORG.ownersPortal`, `?lang=` per page language, `nofollow`): icon-only
  below 1440px. The bar is measured to the pixel — the comment in
  `Header.tsx` has the budget.
- Every page's H1 must equal its registry `h1` — the build gate asserts it.
- ES and EN are **adapted, not translated** (national vs foreign buyer angle).
- Never invent facts, prices or dates. Product numbers come from `PRICING`
  in `src/seo/site.ts`; market-wide figures are framed as typical ranges.
- The SEDETUS episode (Sept 11 2025 listing → Sept 16 2025 clearance) is
  addressed transparently with press citations. Keep the dates exact.
  **The bulletin PDF itself is not obtainable** — SEDETUS publishes no stable
  public URL for it and the owner could not get a copy. The citation chain
  therefore rests on the four dated press reports on `/legalidad-y-permisos`,
  which is what that page's `bulletinNote` now says. Settled; don't re-add a
  TODO for it. (Never put such notes in markdown bodies — HTML comments in
  content pass straight through to the shipped page.)
- No `Review`/`AggregateRating` schema on our own organization (Google
  penalizes self-serving review markup).
- SSR-safety: no `window`/`document` access during render, no `new Date()` in
  rendered copy — pages are server-rendered at build time and hydrated.
- `public/_redirects` must stay deleted; it overrides `netlify.toml` and would
  resurrect the catch-all that broke 404s and duplicated every URL.

## Analytics (inline in `index.html`, do not touch)

GA4 `G-7F35BWLHTZ`, Meta Pixel `680727997874671`, Microsoft Clarity, PostHog.
The lead form (`src/components/sections/FinalCTASection.tsx`) posts to
`netlify/functions/submit-lead.ts` → GoHighLevel, with reCAPTCHA v3 and a
honeypot, and fires `generate_lead` / Pixel `Lead` on success. The build gate
checks all four analytics fingerprints survive prerendering.
