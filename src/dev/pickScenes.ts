// Dev-only: lets the element picker select things inside three.js canvases (jaw models, the 3D wand).
// A canvas registers its scene here; the picker asks "what is under this point?" and "describe this object".
// Nothing here runs unless the picker is installed — it only keeps a small list on window.
import * as THREE from 'three';

export interface PickInfo {
  label: string;
  lines: string[];
  rect: { left: number; top: number; width: number; height: number };
}
export interface PickEntry {
  canvas: HTMLCanvasElement;
  label: string;
  /** Source file of the component that owns this canvas's content (shown in the reference). */
  source?: string;
  /** If set, the canvas only reacts inside this on-screen area (the wand canvases are clipped to the viewer). */
  area?: () => DOMRect | null;
  /** Objects hit under a screen point, nearest first (null if none). */
  pick: (x: number, y: number) => THREE.Object3D | null;
  inspect: (o: THREE.Object3D) => PickInfo;
  /** Extra lines to append for any object of this canvas (e.g. current wand settings). */
  extra?: () => string[];
}

declare global {
  interface Window { __pickScenes?: PickEntry[] }
}

const hex = (c?: THREE.Color) => (c ? '#' + c.getHexString() : '');

export function registerPickScene(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  camera: THREE.Camera,
  opts: { label: string; source?: string; area?: () => DOMRect | null; extra?: () => string[]; ignore?: (o: THREE.Object3D) => boolean },
): () => void {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const box = new THREE.Box3();

  const entry: PickEntry = {
    canvas,
    label: opts.label,
    source: opts.source,
    area: opts.area,
    extra: opts.extra,
    pick(x, y) {
      const r = canvas.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      let hits: THREE.Intersection[] = [];
      try { hits = raycaster.intersectObjects(scene.children, true); } catch { /* ignore objects that can't be raycast */ }
      for (const h of hits) {
        const o = h.object as THREE.Mesh;
        if (!o.visible || !(o as any).isMesh) continue;
        if (opts.ignore?.(o)) continue;
        if (o.material && (o.material as THREE.Material).opacity === 0) continue; // invisible helper planes (e.g. scan plane)
        return o;
      }
      return null;
    },
    inspect(o) {
      const r = canvas.getBoundingClientRect();
      box.setFromObject(o);
      let rect = { left: r.left, top: r.top, width: r.width, height: r.height };
      if (!box.isEmpty()) {
        const corners = [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) =>
          new THREE.Vector3(i ? box.max.x : box.min.x, j ? box.max.y : box.min.y, k ? box.max.z : box.min.z))));
        let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
        for (const c of corners) {
          c.project(camera);
          const sx = r.left + ((c.x + 1) / 2) * r.width, sy = r.top + ((1 - c.y) / 2) * r.height;
          l = Math.min(l, sx); rr = Math.max(rr, sx); t = Math.min(t, sy); b = Math.max(b, sy);
        }
        rect = { left: Math.max(l, r.left), top: Math.max(t, r.top), width: Math.min(rr, r.right) - Math.max(l, r.left), height: Math.min(b, r.bottom) - Math.max(t, r.top) };
      }
      const chain: string[] = [];
      for (let n: THREE.Object3D | null = o; n && n !== scene; n = n.parent) chain.push(n.name || n.type);
      const mesh = o as THREE.Mesh;
      const geo = mesh.geometry as THREE.BufferGeometry | undefined;
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material & { color?: THREE.Color } | undefined;
      const size = box.getSize(new THREE.Vector3());
      const pos = o.getWorldPosition(new THREE.Vector3());
      const lines = [
        `Object: ${o.name || o.type} (${o.type})`,
        `Hierarchy: ${chain.reverse().join(' › ') || o.type}`,
        geo ? `Geometry: ${geo.type}, ${geo.attributes.position?.count ?? 0} vertices${geo.index ? `, ${geo.index.count / 3} triangles` : ''}` : '',
        mat ? `Material: ${mat.type}${mat.color ? ' ' + hex(mat.color) : ''}${mat.transparent ? `, opacity ${mat.opacity}` : ''}` : '',
        `Position: ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)} · scale ${o.scale.x.toFixed(3)}, ${o.scale.y.toFixed(3)}, ${o.scale.z.toFixed(3)}`,
        `World size: ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`,
      ].filter(Boolean);
      return { label: `${opts.label}: ${o.name || o.type}`, lines, rect };
    },
  };

  (window.__pickScenes ||= []).push(entry);
  return () => { window.__pickScenes = (window.__pickScenes || []).filter((e) => e !== entry); };
}
