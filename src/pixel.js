/**
 * pixel.js — Pure logic: grid state, flood fill, line/rect drawing
 * No DOM, no side effects. All functions return new state.
 */

export const PALETTE = [
  "#000000", // Black
  "#ffffff", // White
  "#ff0000", // Red
  "#00ff00", // Green
  "#0000ff", // Blue
  "#ffff00", // Yellow
  "#ff00ff", // Magenta
  "#00ffff", // Cyan
  "#ff8800", // Orange
  "#8800ff", // Purple
  "#00ff88", // Mint
  "#ff0088", // Pink
  "#884400", // Brown
  "#444444", // Dark Gray
  "#aaaaaa", // Light Gray
  "#0088ff", // Sky Blue
];

/**
 * Create a new 2D grid of given dimensions.
 * @param {number} width
 * @param {number} height
 * @param {string|null} fillColor - color string or null for transparent
 * @returns {Array<Array<string|null>>}
 */
export function createGrid(width, height, fillColor = null) {
  const grid = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      row.push(fillColor);
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Deep copy a grid.
 * @param {Array<Array<string|null>>} grid
 * @returns {Array<Array<string|null>>}
 */
export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

/**
 * Get grid dimensions.
 * @param {Array<Array<string|null>>} grid
 * @returns {{ width: number, height: number }}
 */
export function gridDimensions(grid) {
  const height = grid.length;
  const width = height > 0 ? grid[0].length : 0;
  return { width, height };
}

/**
 * Get pixel color at (x, y). Returns null if out of bounds.
 * @param {Array<Array<string|null>>} grid
 * @param {number} x
 * @param {number} y
 * @returns {string|null}
 */
export function getPixel(grid, x, y) {
  const { width, height } = gridDimensions(grid);
  if (x < 0 || x >= width || y < 0 || y >= height) return null;
  return grid[y][x];
}

/**
 * Set pixel color at (x, y). Returns new grid. Out-of-bounds calls are no-ops.
 * @param {Array<Array<string|null>>} grid
 * @param {number} x
 * @param {number} y
 * @param {string|null} color
 * @returns {Array<Array<string|null>>}
 */
export function setPixel(grid, x, y, color) {
  const { width, height } = gridDimensions(grid);
  if (x < 0 || x >= width || y < 0 || y >= height) return grid;
  const newGrid = cloneGrid(grid);
  newGrid[y][x] = color;
  return newGrid;
}

/**
 * Flood fill from (x, y) with newColor. Replaces all connected pixels of the same original color.
 * @param {Array<Array<string|null>>} grid
 * @param {number} x
 * @param {number} y
 * @param {string|null} newColor
 * @returns {Array<Array<string|null>>}
 */
export function floodFill(grid, x, y, newColor) {
  const { width, height } = gridDimensions(grid);
  if (x < 0 || x >= width || y < 0 || y >= height) return grid;

  const targetColor = grid[y][x];
  if (targetColor === newColor) return grid; // no-op: already same color

  const newGrid = cloneGrid(grid);
  const stack = [[x, y]];
  const visited = new Set();

  while (stack.length > 0) {
    const [cx, cy] = stack.pop();
    const key = `${cx},${cy}`;
    if (visited.has(key)) continue;
    if (cx < 0 || cx >= width || cy < 0 || cy >= height) continue;
    if (newGrid[cy][cx] !== targetColor) continue;

    visited.add(key);
    newGrid[cy][cx] = newColor;

    stack.push([cx + 1, cy]);
    stack.push([cx - 1, cy]);
    stack.push([cx, cy + 1]);
    stack.push([cx, cy - 1]);
  }

  return newGrid;
}

/**
 * Draw a line from (x0, y0) to (x1, y1) using Bresenham's algorithm.
 * @param {Array<Array<string|null>>} grid
 * @param {number} x0
 * @param {number} y0
 * @param {number} x1
 * @param {number} y1
 * @param {string|null} color
 * @returns {Array<Array<string|null>>}
 */
export function drawLine(grid, x0, y0, x1, y1, color) {
  let newGrid = cloneGrid(grid);

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  let cx = x0;
  let cy = y0;

  while (true) {
    newGrid = setPixel(newGrid, cx, cy, color);
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }

  return newGrid;
}

/**
 * Draw a rectangle outline or filled.
 * @param {Array<Array<string|null>>} grid
 * @param {number} x0
 * @param {number} y0
 * @param {number} x1
 * @param {number} y1
 * @param {string|null} color
 * @param {boolean} filled
 * @returns {Array<Array<string|null>>}
 */
export function drawRect(grid, x0, y0, x1, y1, color, filled = false) {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);

  let newGrid = cloneGrid(grid);
  const { width, height } = gridDimensions(newGrid);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (filled || x === minX || x === maxX || y === minY || y === maxY) {
        newGrid[y][x] = color;
      }
    }
  }

  return newGrid;
}

/**
 * Clear a grid, setting all pixels to fillColor.
 * @param {Array<Array<string|null>>} grid
 * @param {string|null} fillColor
 * @returns {Array<Array<string|null>>}
 */
export function clearGrid(grid, fillColor = null) {
  const { width, height } = gridDimensions(grid);
  return createGrid(width, height, fillColor);
}
