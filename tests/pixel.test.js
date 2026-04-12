/**
 * Tests for pixel.js — run with: node --test tests/pixel.test.js
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  PALETTE,
  createGrid,
  cloneGrid,
  gridDimensions,
  getPixel,
  setPixel,
  floodFill,
  drawLine,
  drawRect,
  clearGrid,
} from "../src/pixel.js";

// ─── createGrid ──────────────────────────────────────────────────────────────

describe("createGrid", () => {
  it("creates a grid with correct dimensions", () => {
    const g = createGrid(4, 3, null);
    assert.equal(g.length, 3);
    assert.equal(g[0].length, 4);
  });

  it("fills with the given color", () => {
    const g = createGrid(2, 2, "#ff0000");
    assert.equal(g[0][0], "#ff0000");
    assert.equal(g[1][1], "#ff0000");
  });

  it("fills with null when no fillColor provided", () => {
    const g = createGrid(3, 3);
    assert.equal(g[0][0], null);
  });

  it("creates a 16x16 grid of correct size", () => {
    const g = createGrid(16, 16, null);
    const { width, height } = gridDimensions(g);
    assert.equal(width, 16);
    assert.equal(height, 16);
  });

  it("creates a 1x1 grid", () => {
    const g = createGrid(1, 1, "#000");
    assert.equal(g[0][0], "#000");
  });
});

// ─── gridDimensions ──────────────────────────────────────────────────────────

describe("gridDimensions", () => {
  it("returns correct dimensions for 8x8 grid", () => {
    const g = createGrid(8, 8, null);
    const { width, height } = gridDimensions(g);
    assert.equal(width, 8);
    assert.equal(height, 8);
  });

  it("returns 0,0 for empty grid", () => {
    const { width, height } = gridDimensions([]);
    assert.equal(width, 0);
    assert.equal(height, 0);
  });
});

// ─── getPixel ────────────────────────────────────────────────────────────────

describe("getPixel", () => {
  it("returns the color at a valid position", () => {
    const g = createGrid(3, 3, null);
    const g2 = setPixel(g, 1, 2, "#00ff00");
    assert.equal(getPixel(g2, 1, 2), "#00ff00");
  });

  it("returns null for out-of-bounds (negative x)", () => {
    const g = createGrid(3, 3, null);
    assert.equal(getPixel(g, -1, 0), null);
  });

  it("returns null for out-of-bounds (too large x)", () => {
    const g = createGrid(3, 3, null);
    assert.equal(getPixel(g, 10, 0), null);
  });

  it("returns null for out-of-bounds (negative y)", () => {
    const g = createGrid(3, 3, null);
    assert.equal(getPixel(g, 0, -1), null);
  });
});

// ─── setPixel ────────────────────────────────────────────────────────────────

describe("setPixel", () => {
  it("sets a pixel and returns a new grid", () => {
    const g = createGrid(3, 3, null);
    const g2 = setPixel(g, 1, 1, "#ff0000");
    assert.equal(g2[1][1], "#ff0000");
  });

  it("does NOT mutate the original grid", () => {
    const g = createGrid(3, 3, null);
    const g2 = setPixel(g, 1, 1, "#ff0000");
    assert.equal(g[1][1], null); // original unchanged
    assert.notEqual(g, g2);
  });

  it("is a no-op for out-of-bounds and returns same grid", () => {
    const g = createGrid(3, 3, "#aaa");
    const g2 = setPixel(g, 100, 100, "#fff");
    // All pixels unchanged
    assert.equal(g2[0][0], "#aaa");
  });

  it("can set a pixel to null (erase)", () => {
    const g = createGrid(3, 3, "#fff");
    const g2 = setPixel(g, 0, 0, null);
    assert.equal(g2[0][0], null);
    assert.equal(g[0][0], "#fff"); // original unchanged
  });
});

// ─── cloneGrid ───────────────────────────────────────────────────────────────

describe("cloneGrid", () => {
  it("produces a deep copy", () => {
    const g = createGrid(2, 2, "#fff");
    const g2 = cloneGrid(g);
    g2[0][0] = "#000";
    assert.equal(g[0][0], "#fff"); // original unchanged
  });
});

// ─── floodFill ───────────────────────────────────────────────────────────────

describe("floodFill", () => {
  it("fills a single isolated pixel", () => {
    const g = createGrid(3, 3, null);
    const g2 = floodFill(g, 1, 1, "#ff0000");
    // All null pixels should be filled
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 3; x++)
        assert.equal(g2[y][x], "#ff0000");
  });

  it("fills a connected region bounded by another color", () => {
    let g = createGrid(5, 5, null);
    // Add a border of red
    for (let i = 0; i < 5; i++) {
      g = setPixel(g, i, 0, "#ff0000");
      g = setPixel(g, i, 4, "#ff0000");
      g = setPixel(g, 0, i, "#ff0000");
      g = setPixel(g, 4, i, "#ff0000");
    }
    // Fill inside from center
    const g2 = floodFill(g, 2, 2, "#0000ff");
    assert.equal(g2[2][2], "#0000ff");
    assert.equal(g2[1][1], "#0000ff"); // inside
    assert.equal(g2[0][0], "#ff0000"); // border unchanged
  });

  it("is a no-op when filling with the same color", () => {
    const g = createGrid(3, 3, "#aaaaaa");
    const g2 = floodFill(g, 1, 1, "#aaaaaa");
    // Returns same reference or equal content, but no crash
    assert.equal(g2[0][0], "#aaaaaa");
  });

  it("does not fill outside bounded region", () => {
    let g = createGrid(4, 4, null);
    g = setPixel(g, 2, 0, "#ff0000");
    g = setPixel(g, 2, 1, "#ff0000");
    g = setPixel(g, 2, 2, "#ff0000");
    g = setPixel(g, 2, 3, "#ff0000");
    // Fill left side
    const g2 = floodFill(g, 0, 0, "#0000ff");
    assert.equal(g2[0][0], "#0000ff");
    assert.equal(g2[0][3], null); // right side untouched
    assert.equal(g2[0][2], "#ff0000"); // wall intact
  });

  it("handles out-of-bounds origin gracefully", () => {
    const g = createGrid(3, 3, null);
    const g2 = floodFill(g, -1, -1, "#red");
    // Should return original grid unchanged
    assert.equal(g2[0][0], null);
  });

  it("does NOT mutate the original grid", () => {
    const g = createGrid(3, 3, null);
    const g2 = floodFill(g, 0, 0, "#ff0000");
    assert.equal(g[0][0], null); // original unchanged
    assert.equal(g2[0][0], "#ff0000");
  });
});

// ─── drawLine ────────────────────────────────────────────────────────────────

describe("drawLine", () => {
  it("draws a horizontal line", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawLine(g, 0, 2, 4, 2, "#fff");
    for (let x = 0; x <= 4; x++) {
      assert.equal(g2[2][x], "#fff", `pixel at (${x},2) should be #fff`);
    }
  });

  it("draws a vertical line", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawLine(g, 2, 0, 2, 4, "#fff");
    for (let y = 0; y <= 4; y++) {
      assert.equal(g2[y][2], "#fff", `pixel at (2,${y}) should be #fff`);
    }
  });

  it("draws a diagonal line (Bresenham)", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawLine(g, 0, 0, 4, 4, "#fff");
    for (let i = 0; i <= 4; i++) {
      assert.equal(g2[i][i], "#fff", `pixel at (${i},${i}) should be #fff`);
    }
  });

  it("draws a single pixel when start == end", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawLine(g, 2, 2, 2, 2, "#fff");
    assert.equal(g2[2][2], "#fff");
  });

  it("does NOT mutate the original grid", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawLine(g, 0, 0, 4, 0, "#fff");
    assert.equal(g[0][0], null);
    assert.equal(g2[0][0], "#fff");
  });
});

// ─── drawRect ────────────────────────────────────────────────────────────────

describe("drawRect", () => {
  it("draws outline rectangle", () => {
    const g = createGrid(6, 6, null);
    const g2 = drawRect(g, 1, 1, 4, 4, "#fff", false);
    // Corners should be drawn
    assert.equal(g2[1][1], "#fff");
    assert.equal(g2[1][4], "#fff");
    assert.equal(g2[4][1], "#fff");
    assert.equal(g2[4][4], "#fff");
    // Inside should be null
    assert.equal(g2[2][2], null);
    assert.equal(g2[3][3], null);
  });

  it("draws filled rectangle", () => {
    const g = createGrid(6, 6, null);
    const g2 = drawRect(g, 1, 1, 4, 4, "#fff", true);
    for (let y = 1; y <= 4; y++) {
      for (let x = 1; x <= 4; x++) {
        assert.equal(g2[y][x], "#fff", `pixel at (${x},${y}) should be #fff`);
      }
    }
  });

  it("works when coords are inverted (x1 < x0)", () => {
    const g = createGrid(6, 6, null);
    const g2 = drawRect(g, 4, 4, 1, 1, "#fff", true);
    assert.equal(g2[1][1], "#fff");
    assert.equal(g2[4][4], "#fff");
  });

  it("draws a 1-pixel rect (point)", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawRect(g, 2, 2, 2, 2, "#fff", false);
    assert.equal(g2[2][2], "#fff");
  });

  it("does NOT mutate the original grid", () => {
    const g = createGrid(5, 5, null);
    const g2 = drawRect(g, 0, 0, 4, 4, "#fff", false);
    assert.equal(g[0][0], null);
    assert.equal(g2[0][0], "#fff");
  });
});

// ─── clearGrid ───────────────────────────────────────────────────────────────

describe("clearGrid", () => {
  it("sets all pixels to null", () => {
    const g = createGrid(3, 3, "#ff0000");
    const g2 = clearGrid(g, null);
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 3; x++)
        assert.equal(g2[y][x], null);
  });

  it("sets all pixels to a given color", () => {
    const g = createGrid(3, 3, null);
    const g2 = clearGrid(g, "#000000");
    assert.equal(g2[0][0], "#000000");
    assert.equal(g2[2][2], "#000000");
  });

  it("preserves grid dimensions", () => {
    const g = createGrid(4, 8, "#aaa");
    const g2 = clearGrid(g, null);
    const { width, height } = gridDimensions(g2);
    assert.equal(width, 4);
    assert.equal(height, 8);
  });

  it("does NOT mutate the original grid", () => {
    const g = createGrid(3, 3, "#ff0000");
    const g2 = clearGrid(g, null);
    assert.equal(g[0][0], "#ff0000"); // original unchanged
    assert.equal(g2[0][0], null);
  });
});

// ─── PALETTE ─────────────────────────────────────────────────────────────────

describe("PALETTE", () => {
  it("has 16 colors", () => {
    assert.equal(PALETTE.length, 16);
  });

  it("all entries are valid hex color strings", () => {
    for (const c of PALETTE) {
      assert.match(c, /^#[0-9a-fA-F]{6}$/, `${c} is not a valid hex color`);
    }
  });

  it("has no duplicate colors", () => {
    const unique = new Set(PALETTE);
    assert.equal(unique.size, PALETTE.length);
  });
});
