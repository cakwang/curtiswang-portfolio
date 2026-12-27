# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Curtis Wang's personal portfolio — a static HTML/CSS/vanilla JS site with no build step. Open any HTML file directly in a browser to preview. There is no `package.json`, no bundler, and no server required.

## Local Development

To preview the site during development:
1. Open any `.html` file directly in a browser (e.g., `index.html`, `pages/about.html`)
2. Navigate between pages using the sidebar links — they will change the browser URL without requiring a server
3. Reload the browser after editing HTML or CSS to see changes

All dependencies are loaded from CDN (GSAP, Font Awesome), so there is nothing to install or build. For the **Ideas iframe**, opening individual essay pages (`pages/ideas/*.html`) directly in the browser will work, but to test the full two-pane layout and tag filtering, open `pages/ideas.html` and use the list on the left.

## Quick Start & Testing

**To preview a page:**
- **From the root:** Open `index.html` directly in your browser (drag-and-drop into browser tab, or use `File > Open File`)
- **From subdirectories:** Open `pages/about.html`, `pages/projects.html`, etc. directly in the browser
- **For Ideas section:** Open `pages/ideas.html` to test the two-pane layout and tag filtering. Click list entries to load essays in the right pane.

**If you need a local HTTP server** (e.g., to test CORS or for consistency): Run `python -m http.server 8000` (Python 3) or `npx http-server` (Node.js), then visit `http://localhost:8000`. This is optional — direct file opening works fine.

**Reload the page** after editing HTML or CSS in your editor to see changes. Browser caching is usually not an issue with `file://` URLs, but hard refresh (`Ctrl+Shift+R` or `Cmd+Shift+R`) if needed.

**Test file:** `test_about.html` exists in the root and is used for development/debugging of the About page — not part of the live site.

## Architecture

**Individual Page Navigation:** The site consists of individual HTML pages. All pages are capped at 1440px (`--site-width`): `body` is centered, with left and right borders once the viewport is wider. The fixed 260px left sidebar (navbar) deliberately has no `left` value on desktop, so it sits at the edge of that frame; do not add `left: 0` or size page content in `vw`. It is duplicated across all top-level pages. There is no iframe shell; navigating between pages changes the browser URL.

**Navbar order and labels:** Selected Work (`pages/projects.html`), Think Journal (`pages/ideas.html`), Build Journal (`pages/devjournal.html`), About (`pages/about.html`). File, folder, and class names predate these labels and were kept so URLs stay stable; in this document "Ideas" means the Think Journal and "Build" means the Build Journal. The Think Journal holds informal, idea-first notes; formal writing and publications do not belong there.

**Drafting-grid layout:** pages are flush cells divided by 1px `--color-border` lines, not floating cards. The logo cell and `.header` are both `--row` tall, so one line runs across the full frame. Main patterns, all in `style.css`: 45° diagonal hatch (grouped rule; marks empty space), cross marks where a column divider meets a full-width line (`::before`/`::after` grouped rule, so those elements have no free pseudo-elements; desktop only, never touching an image), and 50/50 text and image splits. Work images are rectangular and always fill their cell (`object-fit: cover`), even if that crops them; only the About portrait is round. Column widths come from `--half`, `--listing-col`, `--meta-col`, and `--about-col`, which round to whole pixels; a column divider is always the `border-right` of the left cell and a row line the `border-bottom` of the row above, so lines meet exactly. Do not use `1fr 1fr` or raw percentages for new columns. Use `--gutter` for cell padding on all four sides, with no per-cell exceptions; it shrinks at 1024px and 768px. The current navbar link is marked with `aria-current` in each page's HTML; on desktop that also draws a dark outline (`--color-panel`) joining the navbar item to the content area.

**Listing pages (Ideas and Build):** both use the same structure: `.header`, then `.listing-intro` (one short paragraph, max 65% wide, with the filters in a row beneath), then `.listing-entries`. Entry dates, titles, and tag pills share styles, and `scripts/listing-filter.js` runs the single-select filter on both. `--listing-col` (1/3, then 1/2 at 1024px, then full width at 768px) sizes the ideas list and the build cards. Change shared parts in one place; only the entries differ (ideas rows vs. thumbnail cards).

**Ideas reader:** `pages/ideas.html` shows the list beside an `<iframe name="ideas-frame">` that loads essay pages. The page scrolls the list while the iframe is sticky. Opening a post adds `.is-open` to `.ideas-viewer` (full-height reader) and `aria-current` to its list link. On mobile the reader sits below the list, and opening a post scrolls to it. A `sessionStorage` handshake lets `index.html` pre-load an essay: the latest-post click sets `ideas-load` and `ideas.html` reads and clears it. The placeholder page (`pages/ideas/placeholder.html`) has a random button that navigates the iframe itself and reports its pick to the parent with `postMessage`; do not read `window.parent` or the iframe's location directly, as `file://` treats them as cross-origin.

**Page types:**
- `index.html` — landing page: one full photo (`.hero`) with the greeting and typewriter on top; the latest post is a tilted sheet peeking over the bottom edge that rises and scales up on hover or focus (CSS transition; the link itself stays still as the hover area, and `fitCard()` in `index.html` measures how far it peeks and how large it can get); signature draw → iris-open → typewriter animation
- `pages/about.html` — bio, skills, resume download; contains a tl;dr component
- `pages/ideas.html` — ideas two-pane viewer
- `pages/projects.html` — project listing grid
- `pages/software.html`, `pages/creative.html` — additional section pages
- `pages/ideas/*.html` — individual essay pages (loaded inside the ideas iframe)
- `pages/projects/*.html` — project detail pages; each contains a tl;dr component
- `pages/devjournal.html` — Build listing: card grid with a single-select category filter
- `pages/devjournal/*.html` — journal detail pages; each embeds its demo in an `<iframe class="journal-demo">`
- `pages/devjournal/<slug>/index.html` — the demos themselves; standalone pages that do not use `style.css` or the navbar

**Build vs. Selected Work:** Build holds quick self-study prototypes (microinteractions, UI experiments, generative art). Selected Work holds curated professional work. Keep the two separate, even though journal entries may also be called "projects".

**CSS files:**
- `style.css` — master stylesheet for all pages; defines `:root` CSS custom properties (see design tokens below)
- `pages/landing-style.css` — landing hero, typewriter, latest-post sheet, and intro styles; used only by `index.html`
- `pages/project-style.css` — orphaned; not linked in any HTML file (safe to reference as a design reference but not active)

**JavaScript:**
- Most JS is inline `<script>` in each HTML file
- `scripts/project-animations.js` — external file; loaded by `pages/projects.html` via GSAP for hover lift/border-pop animations on project cards
- `scripts/listing-filter.js` — external file; category filter for `pages/ideas.html` and `pages/devjournal.html`
- `scripts/mobile-menu.js` — external file; loaded by all top-level pages, all five project detail pages, and all Build detail pages. Wires the hamburger button to slide the `.navbar` in/out as an off-canvas drawer on mobile. Ideas essay pages (inside the iframe) do **not** load it.
- `index.html` animation sequence: GSAP timeline drives signature stroke-dashoffset drawing → iris SVG mask expansion (a white copy of the signature is revealed by the same circle) → signature flies off → navbar slides in over the photo → typewriter start. The photo is the background of `.main-content` and runs under the navbar and mobile header, so the iris reveals it edge to edge

**Mobile navigation boilerplate:** Every page that loads `mobile-menu.js` must also include this HTML at the top of `<body>`:
```html
<div class="mobile-header" id="mobile-header">
    <a href="index.html" class="mobile-logo-link">
        <img src="assets/logo.png" alt="Curtis Wang" class="mobile-logo-img">
    </a>
    <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open navigation">
        <span></span><span></span><span></span>
    </button>
</div>
<div class="mobile-overlay" id="mobile-overlay"></div>
```
Adjust the `href` and `src` paths for pages in subdirectories (e.g. `../index.html`, `../assets/logo.png`).

**External libraries (CDN):**
- GSAP 3.12.5 (`cdnjs`) — used in `index.html`, `pages/about.html`, `pages/projects.html`, and all five `pages/projects/*.html` detail pages
- Font Awesome 6.4.0 (`cdnjs`) — icons; loaded on every page

## Common Development Tasks

### Adding a New Ideas Post
1. Create a new HTML file in `pages/ideas/` following the naming convention `YYYY-MM-DD_slug.html` (e.g., `2026-07-06_my-essay.html`). Use the template from [Ideas Essay Structure](#ideas-essay-structure) below.
2. Add an entry to the list in `pages/ideas.html`:
   - Copy an existing `<li>` in `.ideas-list`, placing it newest first, and update the link, date, title, and tag pills
   - Set `data-tag` to matching `data-filter` values, separated by `|` if there are several (e.g., `data-tag="Learning|Business"`)
3. Add the filename (without path) to the `posts` array in `pages/ideas/placeholder.html` for the randomizer button.
4. If the essay includes images, create a subfolder `pages/ideas/2026-07-06_my-essay/` and place images there.

### Adding a New Project Detail Page
1. Create a new HTML file in `pages/projects/` (e.g., `pages/projects/my-project.html`).
2. Use an existing project detail page as a template (e.g., `pages/projects/what-works.html`). They all follow the same structure: static tl;dr box, sections with h2 headings, and inline images.
3. Add a link in `pages/projects.html` in the main `<main>` content area (inside a `<div class="content-row">`).
4. Adjust the `href` and `src` paths to be relative to the `pages/` directory (see [File Paths & Navbar Synchronization](#file-paths--navbar-synchronization) below).

### Adding a New Build Entry
1. Put the demo in `pages/devjournal/<slug>/` (kebab-case) with an `index.html` entry point and a 4:3 `thumbnail.svg` or `thumbnail.jpg`. An SVG thumbnail must be self-contained; it cannot reference other image files.
2. Copy an existing detail page (e.g., `pages/devjournal/dvd-logo.html`) to `pages/devjournal/<slug>.html`, then update the title, iframe `src`, date, tag, full-screen link, and description.
3. Add a `.journal-card` to `pages/devjournal.html`, newest first. Its `data-tag` must match a `data-filter` button; add a button for a new category.

### Updating Navigation Links
**⚠️ Important:** The navbar is duplicated across all top-level pages (`index.html`, `pages/about.html`, `pages/ideas.html`, `pages/projects.html`, `pages/devjournal.html`, `pages/software.html`, `pages/creative.html`), all five project detail pages, and all Build detail pages (`pages/devjournal/*.html`). When updating navbar content or styling, **changes must be made to all occurrences** or they will be inconsistent.

Future enhancement: Consider consolidating this into a shared include or component if this becomes a maintenance burden.

## File Paths & Navbar Synchronization

**From root-level pages** (`index.html`):
```
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="pages/landing-style.css">
<script src="scripts/mobile-menu.js"></script>
<img src="assets/logo.png">
<a href="pages/about.html">About</a>  <!-- Link to pages/ subdirectory -->
```

**From subdirectory pages** (`pages/about.html`, `pages/projects.html`, etc.):
```
<link rel="stylesheet" href="../style.css">  <!-- Go up one level -->
<script src="../scripts/mobile-menu.js">      <!-- Go up one level -->
<img src="../assets/logo.png">               <!-- Go up one level -->
<a href="about.html">About</a>               <!-- Stay in pages/ directory -->
```

**From project detail pages** (`pages/projects/what-works.html`):
```
<link rel="stylesheet" href="../../style.css">  <!-- Go up two levels -->
<script src="../../scripts/mobile-menu.js">      <!-- Go up two levels -->
<img src="../../assets/logo.png">               <!-- Go up two levels -->
<img src="./what-works/image.png">              <!-- Images stay in project subfolder -->
<a href="../projects.html">Selected Work</a>         <!-- Go up one level to pages/ -->
<a href="../../index.html">Home</a>             <!-- Go up two levels to root -->
```

Always verify relative paths after moving or creating files.

## tl;dr Component

There are two distinct implementations of the tl;dr component in the site:

### Animated Expand/Collapse (pages/about.html only)

On `pages/about.html`, the tl;dr is an **animated, interactive component** that expands on click. It is self-contained: inline `<style>` in `<head>`, HTML in the page body, and an inline `<script>` that uses GSAP for animation. The component sits above the long bio paragraphs.

**HTML structure:**
```html
<div class="tldr-wrapper" id="tldr-wrapper">
    <div class="tldr-header">
        <span>tl;dr</span>
        <i class="fas fa-chevron-down" id="tldr-caret"></i>
    </div>
    <div class="tldr-body" id="tldr-body">
        <p>...</p>
    </div>
</div>
```

**Critical implementation details:**
- `.tldr-body` uses `display: none` (not `height: 0; overflow: hidden`) — this is essential. If the body is `height: 0` but in normal flow, its paragraph content still contributes to the wrapper's intrinsic width, causing the collapsed pill to be full-width.
- `.tldr-wrapper` needs `align-self: flex-start` to prevent flex parent stretching. Without it, flex stretching overrides `inline-block` sizing.
- The collapsed width is pinned via `gsap.set(tldrWrapper, { width: collapsedWidth })` at load — without this, GSAP has no inline width to tween from on first click, causing a cut instead of an animation.
- Expand sequence (0.6s total): width → height → opacity fade-in, each 0.2s, chained via `onComplete`.
- Collapse sequence (0.4s total): opacity fade-out (0.1s) → height (0.15s) → width (0.15s), chained via `onComplete`.
- After height expands, `clearProps: 'height,overflow'` resets the wrapper to reflow naturally; after collapse, `clearProps: 'height,overflow,opacity'` cleans up before `display: none` is set.

### Static tl;dr Box (all five project detail pages)

All project detail pages use a **static, non-interactive tl;dr box** positioned above the "Problem & Learner Context" h2. It is self-contained: inline `<style>` in `<head>` and HTML in the page body. No GSAP or JavaScript is required.

**HTML structure:**
```html
<div class="tldr-box">
    <span class="tldr-label">tl;dr</span>
    <p>...</p>
</div>
```

**Styling notes:**
- `.tldr-box` uses `background-color: #f2f2f2` and `border-radius: 12px` with a subtle border.
- `.tldr-label` is a small caps label block styled with `font-weight: 600` and `letter-spacing: 0.08em`.
- The selector `.project-sections-col .tldr-box + h2 { margin-top: 0; }` preserves flush alignment since adding the tl;dr box before the first `<h2>` would otherwise cause h2 to pick up `margin-top: 40px`.

## Key Design Tokens (defined as CSS custom properties in `style.css` `:root`)

| Token | Value |
|---|---|
| `--color-accent` | `#3c00ff` |
| `--color-accent-tint` | `#e8e2ff` (listing entries on hover) |
| `--color-text` | `#333` |
| `--color-title` | `#111` (entry titles in listings) |
| `--color-text-muted` | `#666` |
| `--color-bg` | `#fcfcfc` |
| `--color-border` | `#dcdcdc` |
| `--color-empty` | `#f6f6f6` (behind hatch lines) |
| `--row` | `132px` |
| `--gutter` | `32px` (24px at 1024px, 20px at 768px) |
| `--transition` | `0.3s ease` |
| `--site-width` | `1440px` |
| `--font-display` | `'Space Mono', monospace` |
| Sidebar width | `260px` |
| Base fonts | Inter (weights 100–900) + Space Mono for headings, always bold (700) except the two static lines on the landing photo, which use 400 (Google Fonts) |
| Responsive breakpoint | `768px` |

## Responsive Design & Testing

The site is designed to work at any viewport size, with a key responsive breakpoint at **`768px`** (defined as `--mobile-breakpoint` in many style rules). 

**Mobile layout changes:**
- Navbar becomes an off-canvas drawer (wired by `scripts/mobile-menu.js`)
- Hamburger menu appears in `mobile-header` at the top
- Main content stacks vertically
- On the Ideas page, the reader moves below the list

**To test mobile views:**
1. Open a page in your browser and press `F12` (or `Cmd+Option+I` on Mac) to open DevTools
2. Click the device toggle icon (top-left of DevTools) to enable responsive design mode
3. Set viewport to mobile sizes (e.g., `375px` width for iPhone-sized) and resize to test the `768px` breakpoint
4. Test navbar open/close and navigation flow
5. Test the Ideas page's tag filtering on mobile

No additional build step needed — the CSS media queries handle all responsive behavior.

## Deployment

The site is served via **GitHub Pages**. No build step — push to the `main` branch and it deploys automatically.

**Configuration files:**
- `.nojekyll` — Present in the root to suppress Jekyll processing; keeps your HTML and CSS as-is
- `CNAME` — Contains the custom domain (`curtisw.com` or similar); GitHub Pages uses this to route traffic to the correct site

When pushing changes, verify that:
1. HTML files are valid and assets are linked with correct relative paths
2. No sensitive information is committed (the `.gitignore` file is minimal; review before committing)
3. GitHub Pages build completes successfully (check the GitHub Actions tab on the repo if needed)

## Known Issues & Incomplete Content

- **Creative project links are broken** — `pages/creative.html` links to pages that don't exist.
- **`pages/about.html` profile blurb** contains unscrubbed draft text — fragments from other people's bios are mixed into the paragraphs below the tagline and tl;dr.
- **`pages/ideas/2024-03-14_photoshop.html`** and **`pages/ideas/2024-02-12_tell.html`** are minimal stubs.
- **`pages/project-style.css`** exists but is not linked anywhere — it is orphaned.

## Style Conventions

- Spacing: cells are padded with `--gutter`
- Hover transitions: `0.3s ease` (via `--transition`) on all interactive elements
- Links use `var(--color-accent)` and `text-decoration: none`; underline appears on hover
- Page titles use `--color-accent` (white on the landing photo); entry titles in listings use `--color-title` with `-0.05em` letter spacing, and turn accent on hover or when open. On hover, navbar links fill with `--color-accent` and turn white; listing entries (projects, ideas, build cards) are a step quieter, with a `--color-accent-tint` background
- Heading hierarchy in navbar: `h2` for nav links
- Placeholder images use `assets/placeholder-16-9.jpg`
- Tags (project, skill, and essay tags) are small gray pills: `10px` text, `3.5px 9px` padding, `var(--color-border)` background. Filters and the About tl;dr button are outlined accent pills: `12px` text, `3px 10px` padding. Tags are the filter design scaled down. Keep both small so they stay secondary to titles

## Ideas Essay Structure

Individual essay files are bare HTML — no navbar, no mobile-header, no GSAP. Just:

```html
<body>
    <div class="ideas-entry">
        <h1>Title</h1>
        <h2>Month DD, YYYY</h2>  <!-- style.css uses h2:after to render a decorative rule -->
        <p class="ideas-post-tag">Tag Name</p>
        <p>Body. Use <span class="highlight">...</span> for callout text.</p>
        <!-- Optional: .image-container for lightbox images -->
        <div class="ideas-footer">
            <p><sup>1</sup>Footnote text.</p>
        </div>
    </div>
</body>
```

All styles are in `style.css` under `.ideas-entry`. The `h2` renders as a date line (not a subheading); `p.ideas-post-tag` renders as a pill tag.

## Content & File Naming

- Ideas files follow `YYYY-MM-DD_slug.html` naming under `pages/ideas/`
- Image subfolders for an essay go at `pages/ideas/YYYY-MM-DD_slug/` (see `2024-02-19_2x2/` for example)
- Project detail pages live in `pages/projects/`
- Build detail pages live in `pages/devjournal/`, each with a same-named demo folder beside it
- When adding a new ideas post, also add it to: the list in `pages/ideas.html` (with correct `data-tag`) and the `posts` array in `pages/ideas/placeholder.html` (filename only, no path prefix)
