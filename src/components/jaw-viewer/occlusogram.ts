import * as THREE from 'three';

/**
 * Figma "Occlusogram" legend (Web-core › View page, node 344:26289):
 * 14 stepped colors, one per 0.1 mm of clearance between the arches.
 * Index 0 = "<0.1" (contact / penetration), index 13 = "1.4".
 * The legend and the 3D heatmap both read from here so they always match.
 */
export const OCC_COLORS = [
  '#6e0000', '#a00a0a', '#c61212', '#ff0000', '#f7771a', '#ffa008', '#ffd600',
  '#ffe500', '#54bf00', '#2ce9c6', '#0ff4fc', '#3fbaff', '#0197ec', '#0066ff',
] as const;
export const OCC_LABELS = ['<0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1', '1.2', '1.3', '1.4'];

export type OccStep = 0.1 | 0.2;

/** Farthest clearance that still gets a color; beyond it the scan shows through. */
export const OCC_MAX_MM = 1.4;

/** Legend swatch index → color shown for that swatch at the chosen step (0.2 merges pairs). */
export function occSwatchColor(index: number, step: OccStep): string {
  return OCC_COLORS[step === 0.2 ? index - (index % 2) : index];
}

/** Clearance in mm → color index, or -1 when it is past the scale. */
export function occColorIndex(mm: number, step: OccStep): number {
  if (!(mm <= OCC_MAX_MM)) return -1;
  const i = Math.min(OCC_COLORS.length - 1, Math.floor(mm / 0.1));
  return step === 0.2 ? i - (i % 2) : i;
}

const RGB = OCC_COLORS.map(h => new THREE.Color(h));
/** Linear-space RGB for a color index, ready for a vertex attribute. */
export function occRgb(index: number): [number, number, number] {
  const c = RGB[index];
  return [c.r, c.g, c.b];
}

// ── Inter-arch clearance ─────────────────────────────────────────────────────
// "Both Arches.ply" is Lower.ply followed by Upper.ply in the same coordinate frame,
// so the first `lowerCount` vertices are the lower arch and the rest the upper arch.
// For every vertex we measure the distance (PLY units = mm) to the nearest vertex
// of the opposing arch. Single-jaw meshes keep their vertex order, so vertex i of
// Lower.ply is index i here and vertex j of Upper.ply is lowerCount + j.

const _cache = new WeakMap<THREE.BufferGeometry, Float32Array>();

export function interArchClearance(both: THREE.BufferGeometry, lowerCount: number): Float32Array {
  const hit = _cache.get(both);
  if (hit) return hit;

  const p = both.attributes.position.array as ArrayLike<number>;
  const n = both.attributes.position.count;
  const out = new Float32Array(n).fill(Infinity);
  _cache.set(both, out);
  if (lowerCount <= 0 || lowerCount >= n) return out;

  // Only the band where the arches meet can be within range: between the lowest point of the
  // upper arch and the highest point of the lower arch (Z is vertical in iTero PLYs), padded.
  let lowerTop = -Infinity, upperBottom = Infinity;
  for (let i = 0; i < lowerCount; i++) lowerTop = Math.max(lowerTop, p[i * 3 + 2]);
  for (let i = lowerCount; i < n; i++) upperBottom = Math.min(upperBottom, p[i * 3 + 2]);
  const zLo = Math.min(upperBottom, lowerTop) - OCC_MAX_MM;
  const zHi = Math.max(upperBottom, lowerTop) + OCC_MAX_MM;

  const CELL = 0.5; // mm
  const RINGS = Math.ceil(OCC_MAX_MM / CELL); // search radius in cells
  const TARGET_STRIDE = 2; // every 2nd vertex is plenty: mesh spacing is ~0.15 mm

  // Bounds of the band
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const z = p[i * 3 + 2];
    if (z < zLo || z > zHi) continue;
    const x = p[i * 3], y = p[i * 3 + 1];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  if (!isFinite(minX)) return out;
  const nx = Math.floor((maxX - minX) / CELL) + 1;
  const ny = Math.floor((maxY - minY) / CELL) + 1;
  const nz = Math.floor((zHi - zLo) / CELL) + 1;
  const cellOf = (i: number) =>
    (Math.floor((p[i * 3 + 2] - zLo) / CELL) * ny + Math.floor((p[i * 3 + 1] - minY) / CELL)) * nx + Math.floor((p[i * 3] - minX) / CELL);

  // Counting-sort grid of one arch's band vertices: start[c]..start[c+1] index into items
  const buildGrid = (from: number, to: number) => {
    const cells = nx * ny * nz;
    const start = new Uint32Array(cells + 1);
    const ids: number[] = [];
    for (let i = from; i < to; i += TARGET_STRIDE) {
      const z = p[i * 3 + 2];
      if (z < zLo || z > zHi) continue;
      ids.push(i);
      start[cellOf(i) + 1]++;
    }
    for (let c = 0; c < cells; c++) start[c + 1] += start[c];
    const fill = start.slice(0, cells);
    const items = new Uint32Array(ids.length);
    for (const i of ids) items[fill[cellOf(i)]++] = i;
    return { start, items };
  };

  const measure = (from: number, to: number, grid: { start: Uint32Array; items: Uint32Array }) => {
    const { start, items } = grid;
    for (let i = from; i < to; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      if (z < zLo || z > zHi) continue;
      const cx = Math.floor((x - minX) / CELL), cy = Math.floor((y - minY) / CELL), cz = Math.floor((z - zLo) / CELL);
      let best = OCC_MAX_MM * OCC_MAX_MM + 1e-6;
      // Grow the search shell by shell; stop once no closer point can exist further out
      for (let r = 0; r <= RINGS; r++) {
        if (r > 0 && (r - 1) * CELL * ((r - 1) * CELL) > best) break;
        for (let dz = -r; dz <= r; dz++) {
          const z2 = cz + dz; if (z2 < 0 || z2 >= nz) continue;
          for (let dy = -r; dy <= r; dy++) {
            const y2 = cy + dy; if (y2 < 0 || y2 >= ny) continue;
            const onShellYZ = Math.abs(dz) === r || Math.abs(dy) === r;
            for (let dx = -r; dx <= r; dx += onShellYZ ? 1 : 2 * r || 1) {
              const x2 = cx + dx; if (x2 < 0 || x2 >= nx) continue;
              const c = (z2 * ny + y2) * nx + x2;
              for (let k = start[c], e = start[c + 1]; k < e; k++) {
                const j = items[k] * 3;
                const ex = p[j] - x, ey = p[j + 1] - y, ez = p[j + 2] - z;
                const d = ex * ex + ey * ey + ez * ez;
                if (d < best) best = d;
              }
            }
          }
        }
      }
      if (best <= OCC_MAX_MM * OCC_MAX_MM) out[i] = Math.sqrt(best);
    }
  };

  measure(0, lowerCount, buildGrid(lowerCount, n));
  measure(lowerCount, n, buildGrid(0, lowerCount));

  // Penetration: a lower vertex above the upper arch's occlusal surface (or an upper vertex below
  // the lower arch's) is inside the opposing tooth — that is the tightest contact, "<0.1".
  // Height maps in XY: lowest upper point and highest lower point per column.
  const cols = nx * ny;
  const upperFloor = new Float32Array(cols).fill(Infinity);
  const lowerRoof = new Float32Array(cols).fill(-Infinity);
  const colOf = (i: number) => Math.floor((p[i * 3 + 1] - minY) / CELL) * nx + Math.floor((p[i * 3] - minX) / CELL);
  for (let i = 0; i < n; i++) {
    const z = p[i * 3 + 2];
    if (z < zLo || z > zHi) continue;
    const c = colOf(i);
    if (i < lowerCount) { if (z > lowerRoof[c]) lowerRoof[c] = z; }
    else if (z < upperFloor[c]) upperFloor[c] = z;
  }
  for (let i = 0; i < n; i++) {
    const z = p[i * 3 + 2];
    if (z < zLo || z > zHi) continue;
    const c = colOf(i);
    if (i < lowerCount ? z > upperFloor[c] : z < lowerRoof[c]) out[i] = 0;
  }
  return out;
}
