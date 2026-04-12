/**
 * i18n.js — Japanese/English translations
 */

export const translations = {
  ja: {
    title: "ピクセルアートエディタ",
    tools: {
      pencil: "鉛筆 (P)",
      eraser: "消しゴム (E)",
      fill: "塗りつぶし (F)",
      line: "直線 (L)",
      rect: "矩形 (R)",
      eyedropper: "スポイト (I)",
    },
    palette: "パレット",
    customColor: "カスタムカラー",
    canvasSize: "キャンバスサイズ",
    gridLines: "グリッド線",
    zoom: "ズーム",
    undo: "元に戻す (Z)",
    redo: "やり直す (Shift+Z)",
    clear: "クリア",
    exportPng: "PNG 書き出し",
    importImage: "画像を読込",
    layers: "レイヤー",
    layer1: "レイヤー 1",
    toggleGrid: "グリッド切替",
    filled: "塗りつぶし",
    outline: "アウトライン",
    coords: "座標",
    color: "色",
    status: {
      ready: "準備完了",
      drawing: "描画中",
      filled: "塗りつぶし完了",
    },
    confirmClear: "キャンバスをクリアしますか？",
    exportSuccess: "PNG を書き出しました",
    importError: "画像の読み込みに失敗しました",
  },
  en: {
    title: "Pixel Art Editor",
    tools: {
      pencil: "Pencil (P)",
      eraser: "Eraser (E)",
      fill: "Fill (F)",
      line: "Line (L)",
      rect: "Rectangle (R)",
      eyedropper: "Eyedropper (I)",
    },
    palette: "Palette",
    customColor: "Custom Color",
    canvasSize: "Canvas Size",
    gridLines: "Grid Lines",
    zoom: "Zoom",
    undo: "Undo (Z)",
    redo: "Redo (Shift+Z)",
    clear: "Clear",
    exportPng: "Export PNG",
    importImage: "Import Image",
    layers: "Layers",
    layer1: "Layer 1",
    toggleGrid: "Toggle Grid",
    filled: "Filled",
    outline: "Outline",
    coords: "Coords",
    color: "Color",
    status: {
      ready: "Ready",
      drawing: "Drawing",
      filled: "Fill applied",
    },
    confirmClear: "Clear the canvas?",
    exportSuccess: "PNG exported",
    importError: "Failed to load image",
  },
};

/**
 * Get the user's preferred language (ja or en).
 * @returns {'ja'|'en'}
 */
export function detectLanguage() {
  const lang = navigator.language || "en";
  return lang.startsWith("ja") ? "ja" : "en";
}

/**
 * Create a translator function for the given language.
 * @param {'ja'|'en'} lang
 * @returns {function(string): string}
 */
export function createT(lang) {
  const dict = translations[lang] || translations.en;
  return function t(key) {
    const parts = key.split(".");
    let val = dict;
    for (const p of parts) {
      if (val == null) return key;
      val = val[p];
    }
    return val ?? key;
  };
}
