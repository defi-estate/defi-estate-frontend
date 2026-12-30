/**
 * Pure helpers for the share mosaic: a property photo split into tiles, where
 * photo tiles are shares already sold and the rest is still a blueprint.
 */

export interface Tile {
  col: number;
  row: number;
}

/** Small deterministic hash in [0, 1), so the layout never changes between renders. */
function noise(col: number, row: number): number {
  const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Tiles in building order: ground floor first, with a ragged working edge. */
export function buildOrder(cols: number, rows: number, raggedness = 2.4): Tile[] {
  const tiles: (Tile & { at: number })[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      tiles.push({ col, row, at: rows - 1 - row + noise(col, row) * raggedness });
    }
  }
  return tiles.sort((a, b) => a.at - b.at).map(({ col, row }) => ({ col, row }));
}

/**
 * How many tiles a number of shares fills. Any positive amount shows at least
 * one tile, and only a complete sale fills the last one.
 */
export function tilesForShares(shares: number, totalShares: number, tileCount: number): number {
  if (shares <= 0 || totalShares <= 0) return 0;
  if (shares >= totalShares) return tileCount;
  return Math.min(tileCount - 1, Math.max(1, Math.round((shares / totalShares) * tileCount)));
}

/** Eases past the target and settles back, like a brick being set down. */
export function easeOutBack(t: number): number {
  const c = 1.4;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

/**
 * Sobel edge strength per pixel (0-255) from RGBA data: the line drawing that
 * turns a photo into its own blueprint.
 */
export function traceEdges(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const luma = new Float32Array(width * height);
  for (let i = 0; i < luma.length; i++) {
    luma[i] = 0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]!;
  }
  const edges = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const tl = luma[i - width - 1]!;
      const tr = luma[i - width + 1]!;
      const bl = luma[i + width - 1]!;
      const br = luma[i + width + 1]!;
      const gx = tr + 2 * luma[i + 1]! + br - tl - 2 * luma[i - 1]! - bl;
      const gy = bl + 2 * luma[i + width]! + br - tl - 2 * luma[i - width]! - tr;
      // Drop faint texture (foliage, sky noise) and keep structural lines.
      edges[i] = Math.max(0, Math.min(255, (Math.hypot(gx, gy) - 60) * 0.9));
    }
  }
  return edges;
}
