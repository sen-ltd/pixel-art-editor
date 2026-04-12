/**
 * main.js — DOM interaction, canvas rendering, tool state management
 */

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
} from "./pixel.js";

import { detectLanguage, createT } from "./i18n.js";

// ─── State ───────────────────────────────────────────────────────────────────

const lang = detectLanguage();
const t = createT(lang);

const MAX_HISTORY = 20;

let state = {
  grid: createGrid(16, 16, null),
  gridWidth: 16,
  gridHeight: 16,
  currentColor: PALETTE[0],
  tool: "pencil",
  zoom: 4,
  showGrid: true,
  rectFilled: false,
  history: [],
  future: [],
  isDrawing: false,
  lineStart: null,
  rectStart: null,
  previewGrid: null, // for line/rect preview
};

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const previewCanvas = document.getElementById("preview-canvas");
const previewCtx = previewCanvas.getContext("2d");

const paletteEl = document.getElementById("palette");
const colorPickerEl = document.getElementById("color-picker");
const toolButtons = document.querySelectorAll("[data-tool]");
const sizeSelect = document.getElementById("size-select");
const zoomSelect = document.getElementById("zoom-select");
const gridToggle = document.getElementById("grid-toggle");
const undoBtn = document.getElementById("undo-btn");
const redoBtn = document.getElementById("redo-btn");
const clearBtn = document.getElementById("clear-btn");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importInput = document.getElementById("import-input");
const rectModeBtn = document.getElementById("rect-mode-btn");
const coordsEl = document.getElementById("coords");
const statusEl = document.getElementById("status");
const currentColorEl = document.getElementById("current-color");

// ─── Rendering ───────────────────────────────────────────────────────────────

function canvasSize() {
  return {
    w: state.gridWidth * state.zoom,
    h: state.gridHeight * state.zoom,
  };
}

function resizeCanvases() {
  const { w, h } = canvasSize();
  canvas.width = w;
  canvas.height = h;
  previewCanvas.width = w;
  previewCanvas.height = h;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  previewCanvas.style.width = w + "px";
  previewCanvas.style.height = h + "px";
}

function renderGrid(targetCtx, grid, zoom, showGrid) {
  const { width, height } = gridDimensions(grid);
  targetCtx.clearRect(0, 0, width * zoom, height * zoom);

  // Draw checkerboard for transparency
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = grid[y][x];
      if (color === null) {
        // Checkerboard pattern
        const checker = (x + y) % 2 === 0 ? "#cccccc" : "#ffffff";
        targetCtx.fillStyle = checker;
      } else {
        targetCtx.fillStyle = color;
      }
      targetCtx.fillRect(x * zoom, y * zoom, zoom, zoom);
    }
  }

  // Draw grid lines
  if (showGrid && zoom >= 2) {
    targetCtx.strokeStyle = "rgba(0,0,0,0.15)";
    targetCtx.lineWidth = 0.5;
    for (let x = 0; x <= width; x++) {
      targetCtx.beginPath();
      targetCtx.moveTo(x * zoom, 0);
      targetCtx.lineTo(x * zoom, height * zoom);
      targetCtx.stroke();
    }
    for (let y = 0; y <= height; y++) {
      targetCtx.beginPath();
      targetCtx.moveTo(0, y * zoom);
      targetCtx.lineTo(width * zoom, y * zoom);
      targetCtx.stroke();
    }
  }
}

function render() {
  renderGrid(ctx, state.grid, state.zoom, state.showGrid);
  // Clear preview
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
}

function renderPreview() {
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  if (state.previewGrid) {
    renderGrid(previewCtx, state.previewGrid, state.zoom, false);
  }
}

// ─── History ─────────────────────────────────────────────────────────────────

function pushHistory() {
  state.history.push(cloneGrid(state.grid));
  if (state.history.length > MAX_HISTORY) state.history.shift();
  state.future = [];
  updateHistoryButtons();
}

function undo() {
  if (state.history.length === 0) return;
  state.future.push(cloneGrid(state.grid));
  state.grid = state.history.pop();
  render();
  updateHistoryButtons();
}

function redo() {
  if (state.future.length === 0) return;
  state.history.push(cloneGrid(state.grid));
  state.grid = state.future.pop();
  render();
  updateHistoryButtons();
}

function updateHistoryButtons() {
  undoBtn.disabled = state.history.length === 0;
  redoBtn.disabled = state.future.length === 0;
}

// ─── Tool logic ──────────────────────────────────────────────────────────────

function pixelFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const cx = (e.clientX - rect.left) * scaleX;
  const cy = (e.clientY - rect.top) * scaleY;
  const x = Math.floor(cx / state.zoom);
  const y = Math.floor(cy / state.zoom);
  return { x, y };
}

function applyTool(x, y) {
  const { tool, currentColor } = state;

  if (tool === "pencil") {
    pushHistory();
    state.grid = setPixel(state.grid, x, y, currentColor);
    render();
  } else if (tool === "eraser") {
    pushHistory();
    state.grid = setPixel(state.grid, x, y, null);
    render();
  } else if (tool === "fill") {
    pushHistory();
    state.grid = floodFill(state.grid, x, y, currentColor);
    render();
    setStatus(t("status.filled"));
  } else if (tool === "eyedropper") {
    const color = getPixel(state.grid, x, y);
    if (color !== null) {
      setColor(color);
    }
  }
}

function applyDragTool(x, y) {
  const { tool, currentColor } = state;

  if (tool === "pencil") {
    state.grid = setPixel(state.grid, x, y, currentColor);
    render();
  } else if (tool === "eraser") {
    state.grid = setPixel(state.grid, x, y, null);
    render();
  }
}

function applyLinePreview(x1, y1) {
  if (!state.lineStart) return;
  const { x: x0, y: y0 } = state.lineStart;
  const previewOnly = createGrid(state.gridWidth, state.gridHeight, null);
  state.previewGrid = drawLine(previewOnly, x0, y0, x1, y1, state.currentColor);
  renderPreview();
}

function applyRectPreview(x1, y1) {
  if (!state.rectStart) return;
  const { x: x0, y: y0 } = state.rectStart;
  const previewOnly = createGrid(state.gridWidth, state.gridHeight, null);
  state.previewGrid = drawRect(previewOnly, x0, y0, x1, y1, state.currentColor, state.rectFilled);
  renderPreview();
}

// ─── Event handlers ──────────────────────────────────────────────────────────

function onMouseDown(e) {
  e.preventDefault();
  const { x, y } = pixelFromEvent(e);
  state.isDrawing = true;

  if (state.tool === "line") {
    state.lineStart = { x, y };
    state.previewGrid = null;
  } else if (state.tool === "rect") {
    state.rectStart = { x, y };
    state.previewGrid = null;
  } else {
    applyTool(x, y);
  }
}

function onMouseMove(e) {
  const { x, y } = pixelFromEvent(e);
  updateCoords(x, y);

  if (!state.isDrawing) return;

  if (state.tool === "line") {
    applyLinePreview(x, y);
  } else if (state.tool === "rect") {
    applyRectPreview(x, y);
  } else if (state.tool === "pencil" || state.tool === "eraser") {
    applyDragTool(x, y);
  }
}

function onMouseUp(e) {
  if (!state.isDrawing) return;
  state.isDrawing = false;
  const { x, y } = pixelFromEvent(e);

  if (state.tool === "line" && state.lineStart) {
    pushHistory();
    const { x: x0, y: y0 } = state.lineStart;
    state.grid = drawLine(state.grid, x0, y0, x, y, state.currentColor);
    state.lineStart = null;
    state.previewGrid = null;
    render();
  } else if (state.tool === "rect" && state.rectStart) {
    pushHistory();
    const { x: x0, y: y0 } = state.rectStart;
    state.grid = drawRect(state.grid, x0, y0, x, y, state.currentColor, state.rectFilled);
    state.rectStart = null;
    state.previewGrid = null;
    render();
  } else if (state.tool === "pencil" || state.tool === "eraser") {
    // History was pushed on mousedown for single click; for drag we need to finalize
    // For drag painting, push once at end
  }
}

function onMouseLeave() {
  coordsEl.textContent = "";
}

// Touch support
function onTouchStart(e) {
  e.preventDefault();
  onMouseDown(e.touches[0]);
}
function onTouchMove(e) {
  e.preventDefault();
  onMouseMove(e.touches[0]);
}
function onTouchEnd(e) {
  e.preventDefault();
  onMouseUp(e.changedTouches[0]);
}

// ─── Color ───────────────────────────────────────────────────────────────────

function setColor(color) {
  state.currentColor = color;
  currentColorEl.style.backgroundColor = color;
  colorPickerEl.value = color;
  // Update palette selection
  document.querySelectorAll(".palette-color").forEach((el) => {
    el.classList.toggle("selected", el.dataset.color === color);
  });
}

// ─── UI updates ──────────────────────────────────────────────────────────────

function updateCoords(x, y) {
  const { width, height } = gridDimensions(state.grid);
  if (x >= 0 && x < width && y >= 0 && y < height) {
    coordsEl.textContent = `${x}, ${y}`;
  }
}

function setStatus(msg) {
  statusEl.textContent = msg;
  setTimeout(() => (statusEl.textContent = t("status.ready")), 2000);
}

function setActiveTool(tool) {
  state.tool = tool;
  toolButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tool === tool);
  });
  // Show rect mode button only for rect tool
  rectModeBtn.style.display = tool === "rect" ? "inline-flex" : "none";
  // Change cursor
  const cursors = {
    pencil: "crosshair",
    eraser: "cell",
    fill: "crosshair",
    line: "crosshair",
    rect: "crosshair",
    eyedropper: "copy",
  };
  canvas.style.cursor = cursors[tool] || "crosshair";
  previewCanvas.style.cursor = cursors[tool] || "crosshair";
}

// ─── Canvas resize ───────────────────────────────────────────────────────────

function changeCanvasSize(newSize) {
  const size = parseInt(newSize, 10);
  if (state.gridWidth === size && state.gridHeight === size) return;

  pushHistory();
  // Create new grid and copy existing pixels
  const newGrid = createGrid(size, size, null);
  const copyW = Math.min(state.gridWidth, size);
  const copyH = Math.min(state.gridHeight, size);
  for (let y = 0; y < copyH; y++) {
    for (let x = 0; x < copyW; x++) {
      newGrid[y][x] = state.grid[y][x];
    }
  }
  state.grid = newGrid;
  state.gridWidth = size;
  state.gridHeight = size;
  resizeCanvases();
  render();
}

// ─── Export ──────────────────────────────────────────────────────────────────

function exportPng() {
  const exportZoom = 16;
  const { width, height } = gridDimensions(state.grid);
  const offscreen = document.createElement("canvas");
  offscreen.width = width * exportZoom;
  offscreen.height = height * exportZoom;
  const offCtx = offscreen.getContext("2d");

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = state.grid[y][x];
      if (color !== null) {
        offCtx.fillStyle = color;
        offCtx.fillRect(x * exportZoom, y * exportZoom, exportZoom, exportZoom);
      }
    }
  }

  const link = document.createElement("a");
  link.download = "pixel-art.png";
  link.href = offscreen.toDataURL("image/png");
  link.click();
  setStatus(t("exportSuccess"));
}

// ─── Import ──────────────────────────────────────────────────────────────────

function importImage(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const size = state.gridWidth;
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = size;
    const offCtx = offscreen.getContext("2d");
    offCtx.drawImage(img, 0, 0, size, size);
    const imageData = offCtx.getImageData(0, 0, size, size);

    pushHistory();
    let newGrid = createGrid(size, size, null);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const r = imageData.data[i];
        const g = imageData.data[i + 1];
        const b = imageData.data[i + 2];
        const a = imageData.data[i + 3];
        if (a > 10) {
          const hex =
            "#" +
            r.toString(16).padStart(2, "0") +
            g.toString(16).padStart(2, "0") +
            b.toString(16).padStart(2, "0");
          newGrid = setPixel(newGrid, x, y, hex);
        }
      }
    }
    state.grid = newGrid;
    render();
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    setStatus(t("importError"));
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

// ─── Keyboard shortcuts ──────────────────────────────────────────────────────

document.addEventListener("keydown", (e) => {
  // Don't intercept when typing in input
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;

  const key = e.key.toLowerCase();

  if (key === "z" && !e.shiftKey && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    undo();
    return;
  }
  if (key === "z" && e.shiftKey && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    redo();
    return;
  }

  switch (key) {
    case "p": setActiveTool("pencil"); break;
    case "e": setActiveTool("eraser"); break;
    case "f": setActiveTool("fill"); break;
    case "l": setActiveTool("line"); break;
    case "r": setActiveTool("rect"); break;
    case "i": setActiveTool("eyedropper"); break;
    case "z":
      if (e.shiftKey) redo();
      else undo();
      break;
    case "+":
    case "=": {
      const zooms = [1, 2, 4, 8, 16];
      const idx = zooms.indexOf(state.zoom);
      if (idx < zooms.length - 1) {
        state.zoom = zooms[idx + 1];
        zoomSelect.value = state.zoom;
        resizeCanvases();
        render();
      }
      break;
    }
    case "-": {
      const zooms = [1, 2, 4, 8, 16];
      const idx = zooms.indexOf(state.zoom);
      if (idx > 0) {
        state.zoom = zooms[idx - 1];
        zoomSelect.value = state.zoom;
        resizeCanvases();
        render();
      }
      break;
    }
  }
});

// ─── Build palette UI ────────────────────────────────────────────────────────

function buildPalette() {
  paletteEl.innerHTML = "";
  PALETTE.forEach((color) => {
    const btn = document.createElement("button");
    btn.className = "palette-color";
    btn.dataset.color = color;
    btn.style.backgroundColor = color;
    btn.title = color;
    btn.setAttribute("aria-label", color);
    if (color === state.currentColor) btn.classList.add("selected");
    btn.addEventListener("click", () => setColor(color));
    paletteEl.appendChild(btn);
  });
}

// ─── i18n: set text ──────────────────────────────────────────────────────────

function applyTranslations() {
  document.title = t("title");
  document.querySelector("h1").textContent = t("title");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  });

  document.querySelectorAll("[data-tool]").forEach((btn) => {
    const tool = btn.dataset.tool;
    const key = `tools.${tool}`;
    const label = t(key);
    if (label !== key) btn.title = label;
  });
}

// ─── Wire up UI ──────────────────────────────────────────────────────────────

function init() {
  applyTranslations();
  buildPalette();
  resizeCanvases();
  render();
  updateHistoryButtons();

  // Set initial color swatch
  currentColorEl.style.backgroundColor = state.currentColor;
  colorPickerEl.value = state.currentColor;

  // Tool buttons
  toolButtons.forEach((btn) => {
    btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
  });
  setActiveTool("pencil");

  // Size select
  sizeSelect.value = state.gridWidth;
  sizeSelect.addEventListener("change", (e) => changeCanvasSize(e.target.value));

  // Zoom select
  zoomSelect.value = state.zoom;
  zoomSelect.addEventListener("change", (e) => {
    state.zoom = parseInt(e.target.value, 10);
    resizeCanvases();
    render();
  });

  // Grid toggle
  gridToggle.checked = state.showGrid;
  gridToggle.addEventListener("change", () => {
    state.showGrid = gridToggle.checked;
    render();
  });

  // Color picker (custom)
  colorPickerEl.addEventListener("input", (e) => setColor(e.target.value));

  // Undo / Redo
  undoBtn.addEventListener("click", undo);
  redoBtn.addEventListener("click", redo);

  // Clear
  clearBtn.addEventListener("click", () => {
    if (confirm(t("confirmClear"))) {
      pushHistory();
      state.grid = clearGrid(state.grid, null);
      render();
    }
  });

  // Export
  exportBtn.addEventListener("click", exportPng);

  // Import
  importBtn.addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      importImage(file);
      importInput.value = "";
    }
  });

  // Rect mode toggle
  rectModeBtn.addEventListener("click", () => {
    state.rectFilled = !state.rectFilled;
    rectModeBtn.textContent = state.rectFilled ? t("filled") : t("outline");
  });
  rectModeBtn.style.display = "none";

  // Canvas events
  previewCanvas.addEventListener("mousedown", onMouseDown);
  previewCanvas.addEventListener("mousemove", onMouseMove);
  previewCanvas.addEventListener("mouseup", onMouseUp);
  previewCanvas.addEventListener("mouseleave", onMouseLeave);
  previewCanvas.addEventListener("touchstart", onTouchStart, { passive: false });
  previewCanvas.addEventListener("touchmove", onTouchMove, { passive: false });
  previewCanvas.addEventListener("touchend", onTouchEnd, { passive: false });

  statusEl.textContent = t("status.ready");
}

init();
