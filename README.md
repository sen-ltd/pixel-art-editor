# Pixel Art Editor

A pixel art editor built with vanilla JavaScript and the Canvas API. Zero dependencies, no build step — just open `index.html`.

**[Live Demo](https://sen.ltd/portfolio/pixel-art-editor/)**

## Features

- **Canvas grid**: 8×8, 16×16 (default), 32×32, 64×64
- **6 Drawing tools**: Pencil, Eraser, Fill bucket (flood fill), Line, Rectangle (outline/filled), Eyedropper
- **Color palette**: 16 preset NES-inspired colors + custom color picker
- **Undo/Redo**: 20 steps
- **Export as PNG**: scaled 16× for crisp output
- **Import image**: load any image, sampled to grid size
- **Grid lines toggle**
- **Zoom**: 1×, 2×, 4×, 8×, 16×
- **Dark theme**
- **Japanese/English UI** (auto-detected from browser language)

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `P` | Pencil |
| `E` | Eraser |
| `F` | Fill bucket |
| `L` | Line |
| `R` | Rectangle |
| `I` | Eyedropper |
| `Z` | Undo |
| `Shift+Z` | Redo |
| `+` / `-` | Zoom in/out |

## Running Locally

```sh
npm run serve
# open http://localhost:8080
```

## Running Tests

```sh
npm test
```

Tests cover `pixel.js` pure logic (grid operations, flood fill, Bresenham line, rectangle drawing). Requires Node.js 18+.

## Architecture

```
index.html          # App shell + toolbar HTML
style.css           # Dark theme, layout
src/
  pixel.js          # Pure logic: grid state, algorithms (no DOM)
  main.js           # DOM wiring, canvas rendering, tool state
  i18n.js           # ja/en translations
tests/
  pixel.test.js     # 15+ unit tests using node:test
```

All state mutations in `pixel.js` are immutable — functions take a grid and return a new grid, making undo/redo trivial (snapshot history).

## License

MIT — Copyright (c) 2026 SEN LLC (SEN 合同会社)

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/pixel-art-editor/
- 📝 dev.to: https://dev.to/sendotltd/a-pixel-art-editor-with-bresenham-lines-flood-fill-and-immutable-grid-state-337i
<!-- /sen-publish:links -->
