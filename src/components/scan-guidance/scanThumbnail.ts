import * as THREE from 'three';
import { loadJawGeometry, type SavedScan } from './ScanGuidanceViewer';

// Small pictures of saved scans, rendered once each in the same pose as the scan viewer.
const W = 960;
const H = 720;

const byArch: Record<string, Promise<string>> = {};
const byCoverage = new WeakMap<Float32Array, Promise<string>>();

let renderer: THREE.WebGLRenderer | null = null;

/** Crop the empty margin so the scan fills its picture */
function trimToScan(source: HTMLCanvasElement): string {
  const copy = document.createElement('canvas');
  copy.width = W;
  copy.height = H;
  const ctx = copy.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] < 8) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return copy.toDataURL('image/png');
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(copy, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

export interface BuiltScan {
  /** The scan in the same pose as the scan viewer */
  root: THREE.Group;
  /** Where a 40° camera sees all of it */
  cameraPosition: [number, number, number];
  dispose: () => void;
}

/** A saved scan as a 3D object — only the part that was actually scanned */
export async function buildScan(scan: SavedScan): Promise<BuiltScan> {
  const source = await loadJawGeometry(scan.arch);
  const geo = source.clone();
  geo.center();
  if (!geo.attributes.normal) geo.computeVertexNormals();

  // Partly scanned: keep only the triangles the wand has covered
  // (a scan saved on the other 3D model set doesn't match vertex-by-vertex: shown whole)
  if (scan.coverage !== 'full' && scan.coverage.length === geo.attributes.position.count) {
    const reveal = scan.coverage;
    const index = geo.index;
    const count = index ? index.count : geo.attributes.position.count;
    const kept: number[] = [];
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      if (reveal[a] >= 0.3 && reveal[b] >= 0.3 && reveal[c] >= 0.3) kept.push(a, b, c);
    }
    geo.setIndex(kept);
  }

  const material = new THREE.MeshStandardMaterial({
    vertexColors: !!geo.attributes.color,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.setScalar(0.055);
  const pose = new THREE.Group();
  pose.rotation.set(Math.PI * 0.6, 0, Math.PI);
  pose.add(mesh);
  const root = new THREE.Group();
  root.rotation.z = scan.arch === 'bite' ? 0 : Math.PI;
  root.add(pose);

  const sphere = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
  const distance = (sphere.radius / Math.sin((20 * Math.PI) / 180)) * 0.92;
  const cameraPosition = new THREE.Vector3(0, -1.5, 3.5).setLength(distance).toArray() as [number, number, number];
  return { root, cameraPosition, dispose: () => { geo.dispose(); material.dispose(); } };
}

async function render(scan: SavedScan): Promise<string> {
  const built = await buildScan(scan);
  const scene = new THREE.Scene();
  scene.add(built.root, new THREE.AmbientLight(0xffffff, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 6);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 100);
  camera.position.set(...built.cameraPosition);
  camera.lookAt(0, 0, 0);

  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H, false);
  }
  renderer.render(scene, camera);
  const url = trimToScan(renderer.domElement);
  built.dispose();
  return url;
}

export function getScanThumbnail(scan: SavedScan): Promise<string> {
  if (scan.coverage === 'full') return (byArch[scan.arch] ??= render(scan));
  const cached = byCoverage.get(scan.coverage);
  if (cached) return cached;
  const made = render(scan);
  byCoverage.set(scan.coverage, made);
  return made;
}
