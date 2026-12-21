---
title: Themes
description: Six built-in themes, each with a light and a dark variant that follows your terminal, plus the format for your own.
order: 6
---

# Themes

Every theme has a light and a dark variant. The sidecar picks the variant that matches your terminal and switches when the terminal changes, so an app stays readable when your system flips between light and dark mode.

## Presets

| Id            | Name        | Description                                                  |
| ------------- | ----------- | ------------------------------------------------------------ |
| `neutral`     | Neutral     | Quiet greys with one blue accent. The default.               |
| `wavez`       | Wavez       | Wavez violet on near black, with a lime spark for wins.      |
| `fuse`        | Fuse        | Fuse mint green on deep forest surfaces, lime for live work. |
| `catppuccin`  | Catppuccin  | Soothing pastels: Mocha in the dark, Latte in the light.     |
| `tokyo-night` | Tokyo Night | Neon city blues: Night in the dark, Day in the light.        |
| `gruvbox`     | Gruvbox     | Retro warm groove with an orange accent, dark and light.     |

Pick one per app with the top-level `theme` key:

```yaml
title: Night shift
theme: tokyo-night
layout:
  - callout: { tone: accent, text: Rendered with Tokyo Night. }
```

An unknown id falls back to `neutral`, so a typo never stops an app from opening. The sidecar's top-right corner shows the active theme and mode, for example `Tokyo Night · dark`.

To see every theme with swatches of its accent, success, warning and danger colors in both variants:

```bash
tuicraft themes
```

## Light and dark

The sidecar decides between light and dark in this order:

1. `TUICRAFT_MODE=light` or `TUICRAFT_MODE=dark` in the environment, if set.
2. The color scheme the terminal reports (terminals that support the color scheme query, such as Rex, Ghostty, Kitty and Contour).
3. The terminal's background color, read with an OSC 11 query: a light background means light mode.
4. The `COLORFGBG` environment variable, if the terminal sets it.
5. Dark.

When the terminal announces a change of scheme or background, the sidecar switches without restarting the app.

## Custom themes

Custom themes are JSON files, one theme per file, in `~/.config/tuicraft/themes/<id>.json` (all projects) or `.tuicraft/themes/<id>.json` (one project). The file format and its validation are defined; loading these folders into the sidecar and `tuicraft themes` is in progress.

A theme has an `id` (lowercase letters, digits and dashes), a `name`, an optional `description`, and a `light` and a `dark` object. Each of those must define every token below as a hex color such as `#1a2b3c`.

| Token           | Used for                                               |
| --------------- | ------------------------------------------------------ |
| `background`    | Pane background.                                       |
| `surface`       | Slightly raised areas.                                 |
| `raised`        | Buttons and highlighted rows.                          |
| `border`        | Card and block borders.                                |
| `borderStrong`  | Emphasized borders.                                    |
| `text`          | Body text.                                             |
| `textStrong`    | Headings and values.                                   |
| `textMuted`     | Labels and secondary text.                             |
| `textFaint`     | Hints, placeholders and footers.                       |
| `accent`        | The theme's main color: focus, active tab, highlights. |
| `accentStrong`  | A stronger accent for emphasis.                        |
| `accentSoft`    | A soft accent background.                              |
| `onAccent`      | Text drawn on top of `accent`.                         |
| `connector`     | Lines in trees, steps and flows.                       |
| `selection`     | Selected item background.                              |
| `selectionText` | Selected item text.                                    |
| `info`          | Info tone.                                             |
| `success`       | Success tone and done states.                          |
| `warning`       | Warning tone and pending states.                       |
| `danger`        | Danger tone and failures.                              |
| `working`       | Working and active states, spinners.                   |
| `waiting`       | Waiting on the user.                                   |
| `idle`          | Idle states.                                           |

```json
{
  "id": "paper",
  "name": "Paper",
  "description": "Ink on paper, with a red accent.",
  "dark": {
    "background": "#121212",
    "surface": "#181818",
    "raised": "#202020",
    "border": "#2c2c2c",
    "borderStrong": "#3a3a3a",
    "text": "#d0d0d0",
    "textStrong": "#f5f5f5",
    "textMuted": "#9a9a9a",
    "textFaint": "#666666",
    "accent": "#ff5f56",
    "accentStrong": "#ff8a80",
    "accentSoft": "#3a1d1b",
    "onAccent": "#121212",
    "connector": "#4a4a4a",
    "selection": "#3a1d1b",
    "selectionText": "#f5f5f5",
    "info": "#6cb6ff",
    "success": "#5fd38d",
    "warning": "#e5b54b",
    "danger": "#ff5f56",
    "working": "#6cb6ff",
    "waiting": "#e5b54b",
    "idle": "#9a9a9a"
  },
  "light": {
    "background": "#fdfcf8",
    "surface": "#f6f4ee",
    "raised": "#eeebe3",
    "border": "#dedad0",
    "borderStrong": "#c7c2b5",
    "text": "#2b2a27",
    "textStrong": "#111110",
    "textMuted": "#66635c",
    "textFaint": "#99958b",
    "accent": "#c8302a",
    "accentStrong": "#9e1f1a",
    "accentSoft": "#f8e3e1",
    "onAccent": "#ffffff",
    "connector": "#b3ada0",
    "selection": "#f8e3e1",
    "selectionText": "#111110",
    "info": "#1f6feb",
    "success": "#1a8a57",
    "warning": "#a86b00",
    "danger": "#c8302a",
    "working": "#1f6feb",
    "waiting": "#a86b00",
    "idle": "#66635c"
  }
}
```

Check that `text` on `background` and `onAccent` on `accent` stay readable in both variants; the built-in presets are tested for contrast.
