# tuicraft brand

## The idea

**Cell spark.** A terminal block cursor with one cell lifted out of its corner. The lifted cell turns 45 degrees and becomes a spark. The cursor is where you build, and the spark is the app that comes out of it: build in the terminal.

The mark is made only of terminal-native shapes (a block and a cell), so it stays crisp on a pixel grid, survives at 16 px, and needs no other product's iconography.

## Palette

The spark is always amber. The block and the wordmark are always a neutral (Ink on light, Paper on dark). Wavez violet and lime are a theme preset only, never the brand.

### Brand

| Name | HEX | RGB | Use |
| --- | --- | --- | --- |
| Spark | `#FFB224` | 255 178 36 | The spark on dark backgrounds, app icon, favicon tile, accents in dark UI |
| Spark deep | `#CC7A00` | 204 122 0 | The spark on light backgrounds, accents in light UI (3.3:1 on white) |

### Neutrals, light

| Name | HEX | RGB | Use |
| --- | --- | --- | --- |
| Ink | `#121316` | 18 19 22 | Mark block, wordmark, body text (17.8:1 on Paper bg), app icon and favicon tile |
| Soft | `#3D3C38` | 61 60 56 | Secondary text |
| Muted | `#6B6963` | 107 105 99 | Captions, comments, placeholders (5.3:1 on Paper bg) |
| Line | `#DDDBD3` | 221 219 211 | Borders, dividers, pane splits |
| Surface | `#F1F0EB` | 241 240 235 | Cards, code blocks, panes |
| Paper bg | `#FAFAF7` | 250 250 247 | Page background |

### Neutrals, dark

| Name | HEX | RGB | Use |
| --- | --- | --- | --- |
| Paper | `#F4F3EF` | 244 243 239 | Mark block, wordmark, body text (17.3:1 on Night) |
| Soft | `#C9C7C0` | 201 199 192 | Secondary text |
| Muted | `#8F8D87` | 143 141 135 | Captions, comments, placeholders (5.8:1 on Night) |
| Line | `#2B2D31` | 43 45 49 | Borders, dividers, pane splits |
| Surface | `#17181B` | 23 24 27 | Cards, code blocks, panes |
| Night | `#0E0F11` | 14 15 17 | Page background, social images |

Text on a Spark button is Ink (10.3:1).

## Typography

- **JetBrains Mono** (SIL Open Font License 1.1, free for logos and commercial use) is the only brand typeface.
- Wordmark: JetBrains Mono Bold (700), lowercase `tuicraft`, converted to outlines, with one custom letter: the dot of the `i` is replaced by a small Spark diamond that echoes the mark. Never retype the wordmark; use the SVG.
- Headings: JetBrains Mono 700. Body and UI: JetBrains Mono 400 and 500. Code: JetBrains Mono 400.
- Web fallback stack: `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`.
- Every logo and social file is outlined, so none of them need the font installed.

## Clear space and minimum size

- **Clear space:** call the width of the notch (the missing cell in the block) `x`. Keep at least `1x` of empty space on every side of the mark, the wordmark and the lockup. In the lockup, `x` is about a quarter of the lockup's height.
- **Minimum size:** mark 16 px (use the small cut below 32 px), lockup 120 px wide on screen or 30 mm in print, wordmark 80 px wide.
- **Small cut:** `mark-small*.svg` and the 16 px PNGs are redrawn on a 16 px grid (pixel spark, square notch). Use them below 32 px (16 to 24 px). The master `mark*.svg` is snapped to an 8 unit grid, so it stays crisp from 32 px up.

## Which file to use where

All paths are relative to `brand/`. The unsuffixed files `logo/mark.svg`, `logo/mark-small.svg`, `logo/wordmark.svg`, `logo/lockup-horizontal.svg` and `favicon/favicon.svg` are **adaptive**: they show the light-background colours by default and switch to the dark-background colours through `prefers-color-scheme` where the viewer supports it (browsers, favicons). Use the `-light` and `-dark` files when you control the background.

| Need | File |
| --- | --- |
| GitHub README header | `logo/lockup-horizontal-light.svg` and `logo/lockup-horizontal-dark.svg` in a `<picture>` (snippet below) |
| Website header, light theme | `logo/lockup-horizontal-light.svg` |
| Website header, dark theme | `logo/lockup-horizontal-dark.svg` |
| Website header that follows the OS theme | `logo/lockup-horizontal.svg` |
| Mark on a light background (`-light` = for light backgrounds) | `logo/mark-light.svg` |
| Mark on a dark background (`-dark` = for dark backgrounds) | `logo/mark-dark.svg` |
| Mark that follows the OS theme | `logo/mark.svg` |
| Mark below 32 px | `logo/mark-small.svg`, `logo/mark-small-light.svg`, `logo/mark-small-dark.svg` |
| Wordmark only (tight spaces, footers) | `logo/wordmark.svg`, `logo/wordmark-light.svg`, `logo/wordmark-dark.svg` |
| One colour (print, stamps, embroidery, engraving) | `logo/*-black.svg`, `logo/*-white.svg` |
| App icon, avatar, npm or GitHub org picture | `logo/app-icon.svg` or `logo/png/app-icon-*.png` |
| Raster marks | `logo/png/mark-light-{16,32,64,128,256,512,1024}.png`, `logo/png/mark-dark-*.png` |
| Raster lockups and wordmarks | `logo/png/lockup-horizontal-{light,dark}-{600,1200,2400}w.png`, `logo/png/wordmark-*` |
| Website favicons and PWA icons | everything in `favicon/` (head snippet below) |
| Link previews (Open Graph, X, Slack) | `social/og-image.png` (1200 x 630) |
| GitHub repository social preview | `social/github-social.png` (1280 x 640), set in repo Settings, General, Social preview |
| Concept exploration | `concepts/` |

### README snippet

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo/lockup-horizontal-dark.svg">
  <img alt="tuicraft" src="brand/logo/lockup-horizontal-light.svg" height="56">
</picture>
```

### Favicon head snippet

Copy the contents of `favicon/` to the site's web root, then add:

```html
<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="shortcut icon" href="/favicon.ico" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-title" content="tuicraft" />
<link rel="manifest" href="/site.webmanifest" />
```

`favicon.svg` is the transparent small cut and follows the browser theme. `favicon.ico` (16, 32, 48), the PNGs and the manifest icons sit on an Ink tile so they read in any tab bar. The manifest uses relative icon paths, so it also works from a subfolder.

## Do

- Use the master files as they are from 32 px up, and the small cut below 32 px.
- Keep the spark amber whenever colour is available: Spark deep on light, Spark on dark.
- Put the mark on Ink, Night, Paper bg or white. On photos or busy backgrounds, use the app icon tile.
- Use the one-colour black or white files when only one ink is possible.
- Keep the clear space and let the cursor block stay a crisp rectangle.

## Don't

- Don't stretch, rotate, skew or round the corners of the block or the spark.
- Don't move the spark, change its size or turn it into a different star or sparkle.
- Don't recolour the block amber, or use any colour outside the palette (including Wavez violet or lime).
- Don't add shadows, glows, gradients, outlines or CRT effects to the logo.
- Don't retype the wordmark, change its font, or swap the diamond `i` dot for a round one.
- Don't put the light version on dark backgrounds or the dark version on light ones.
- Don't place the mark next to another product's logo inside one shape, or add a prompt sign (`>_`) to it.

## Notes

- Trademark clearance was not checked. Run a trademark and reverse image search before registering the mark.
- Masters are SVG only. There are no PDF, AI or EPS files and no CMYK or Pantone matches yet; get a printed proof before any print run.
