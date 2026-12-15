// Real 3D scan wand (three.js) — replaces the flat WandSilhouette SVG in the tilt3d / rock3d guidance modes.
// A thin, rounded glass wand with the scan window cut out. It tilts / rocks on the same 8s cycle as the CSS ghost
// animation (left, right, up, down) and a curved arrow plays inside the window in the direction it is moving.
// Draws into a fixed canvas on <body>; position and size are read from #fagwand-main each frame. The geometry is
// built once in viewBox units and only scaled afterwards, so the wand never rebuilds or "pulses" in size.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { clipToViewer } from './wandClip';
import { registerPickScene } from '../../dev/pickScenes';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const VB_W = 251, VB_H = 561;
const RECT = { x: 49.7235, y: 30.7254, w: 163.516, h: 267.077, r: 30 };
const CX = RECT.x + RECT.w / 2;
const CY = RECT.y + RECT.h / 2;
const CW = 900, CH = 1200;
const PERSPECTIVE = 800;    // same as the CSS keyframes: perspective(800px)
const PERIOD_MS = 8000;
const MAX_Y = 75, MAX_X = 55; // degrees — identical to gwand-combined
const CLOSER_DEPTH = 380; // how far the wand pushes toward the model in the "get closer" motion
const LIFT_Y = 0.057, LIFT_X = 0.037; // the keyframes also lift the wand by 5.7% / 3.7% of its height at the peak
const PRIMARY = 0x009ace;
const WAND_RADIUS_TOP = 17, WAND_RADIUS_BOTTOM = 38; // default corner radii (viewBox units) — the picker's Wand panel has sliders
import { WAND_COLORS, ARROW_COLORS } from './wandColors';
export { WAND_COLORS, ARROW_COLORS };
function strokeColor(stops: THREE.Color[], u: number): THREE.Color {
  const x = Math.min(1, Math.max(0, u)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return stops[i].clone().lerp(stops[i + 1], x - i);
}

function buildShape(flipY: boolean, radiusTop: number, radiusBottom: number): THREE.Shape {
  const X = (x: number) => x - CX;
  const Y = (y: number) => (flipY ? 1 : -1) * (y - CY);
  // Same proportions as the original wand. radiusTop / radiusBottom round the corners at the top and bottom of the
  // screen (0 = sharp). In the flipped tilt / rock modes the original wand's top edge is at the bottom of the screen.
  const rTopOrig = Math.max(flipY ? radiusBottom : radiusTop, 0.01);
  const rBotOrig = Math.max(flipY ? radiusTop : radiusBottom, 0.01);
  const radius = (radiusTop + radiusBottom) / 2;
  const corners = [[231.7, 1.36], [249.36, 560.04], [1.36, 560.04], [30.5, 1.36]].map(([x, y]) => new THREE.Vector2(X(x), Y(y)));
  const shape = new THREE.Shape();
  const n = corners.length;
  corners.forEach((c, i) => {
    const prev = corners[(i + n - 1) % n], next = corners[(i + 1) % n];
    const R = i === 0 || i === 3 ? rTopOrig : rBotOrig;   // corners 0 and 3 sit on the original top edge
    const r = Math.min(R, c.distanceTo(prev) / 2, c.distanceTo(next) / 2);
    const a = c.clone().add(prev.clone().sub(c).setLength(r));
    const b = c.clone().add(next.clone().sub(c).setLength(r));
    if (i === 0) shape.moveTo(a.x, a.y); else shape.lineTo(a.x, a.y);
    shape.quadraticCurveTo(c.x, c.y, b.x, b.y);
  });
  shape.closePath();

  const { x, y, w, h } = RECT;
  const r = Math.max(2, Math.min(radius * 0.6, 40)); // the scan window's corners follow the wand's radius
  const hole = new THREE.Path();
  hole.moveTo(X(x + r), Y(y));
  hole.lineTo(X(x + w - r), Y(y));
  hole.quadraticCurveTo(X(x + w), Y(y), X(x + w), Y(y + r));
  hole.lineTo(X(x + w), Y(y + h - r));
  hole.quadraticCurveTo(X(x + w), Y(y + h), X(x + w - r), Y(y + h));
  hole.lineTo(X(x + r), Y(y + h));
  hole.quadraticCurveTo(X(x), Y(y + h), X(x), Y(y + h - r));
  hole.lineTo(X(x), Y(y + r));
  hole.quadraticCurveTo(X(x), Y(y), X(x + r), Y(y));
  shape.holes.push(hole);
  return shape;
}

type Axis = 'h' | 'v';

/**
 * Arrow that wraps around the wand like a band: a flat arrow (shaft + head) laid out along its arc length, then bent
 * onto an ellipse around the wand's window. `bend` re-bends it every frame so it can slide along the wand.
 */
function makeRingArrow(radius: number, rz: number, axis: Axis, halfLen = radius * 0.5) {
  // One solid arrow outline (shaft + head) with rounded corners — a clean tip, no overlapping bars.
  const L = halfLen;                       // half arc length (radians × radius)
  const w = 16, hw = 36, headLen = 42, corner = 9;
  const sh = L - headLen;
  const corners = [
    [-L, w * 0.3], [sh, w], [sh, hw], [L, 0], [sh, -hw], [sh, -w], [-L, -w * 0.3],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const pts: THREE.Vector2[] = [];
  const seg = (a: THREE.Vector2, b: THREE.Vector2) => {          // straight edge, densely sampled so it bends smoothly
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 3));
    for (let i = 0; i < n; i++) pts.push(a.clone().lerp(b, i / n));
  };
  const n = corners.length;
  const trimmed = corners.map((c, i) => {                        // round every corner with a small curve
    const prev = corners[(i + n - 1) % n], next = corners[(i + 1) % n];
    const r = Math.min(corner, c.distanceTo(prev) / 2, c.distanceTo(next) / 2);
    const a = c.clone().add(prev.clone().sub(c).setLength(r));
    const b = c.clone().add(next.clone().sub(c).setLength(r));
    return { a, b, c };
  });
  trimmed.forEach((k, i) => {
    const nx = trimmed[(i + 1) % n];
    const curve = new THREE.QuadraticBezierCurve(k.a, k.c, k.b).getPoints(8);
    pts.push(...curve.slice(0, -1));
    seg(k.b, nx.a);
  });
  // Soft, pillowy glass edge
  let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
    depth: 2, bevelEnabled: true, bevelThickness: 3, bevelSize: 2.5, bevelSegments: 6, curveSegments: 4,
  });
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-3);   // shared vertices → smooth normals for the glass shading
  const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>);
  // Opacity gradient: transparent at the tail, solid at the head
  const aU = new Float32Array(base.length / 3);
  for (let i = 0; i < aU.length; i++) aU[i] = Math.min(1, Math.max(0, (base[i * 3] + L) / (2 * L)));
  geo.setAttribute('aU', new THREE.BufferAttribute(aU, 1));
  const pos = geo.attributes.position as THREE.BufferAttribute;

  /** dir: +1 / -1 along the arc; offset: arc-length slide in px. */
  const bend = (dir: 1 | -1, offset: number) => {
    for (let i = 0; i < pos.count; i++) {
      const u = dir * base[i * 3] + offset, v = base[i * 3 + 1], rho = base[i * 3 + 2];
      const phi = u / radius;
      const s = Math.sin(phi), c = Math.cos(phi);
      if (axis === 'h') pos.setXYZ(i, (radius + rho) * s, v, (rz + rho) * c);
      else pos.setXYZ(i, v, (radius + rho) * s, (rz + rho) * c);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { geo, bend };
}

const smooth = (u: number) => Math.sin(u * Math.PI); // 0 → 1 → 0 across a phase

export default function Wand3D({ flipY = false, arrows = true, animate = true }: { flipY?: boolean; arrows?: boolean; animate?: boolean }) {
  const arrowsRef = useRef(arrows);
  arrowsRef.current = arrows;
  // When false the wand is just a still silhouette: no motion and no arrows (guidance is off, or the user is moving the wand)
  const animateRef = useRef(animate);
  animateRef.current = animate;

  useEffect(() => {
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, { position: 'fixed', pointerEvents: 'none', zIndex: '199', width: CW + 'px', height: CH + 'px' });
    document.body.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(CW, CH, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera((2 * Math.atan(CH / 2 / PERSPECTIVE) * 180) / Math.PI, CW / CH, 10, 8000);
    camera.position.set(0, 0, PERSPECTIVE);
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(-300, 400, 600);
    scene.add(key);

    // Everything lives in viewBox units inside `pivot`; pivot.scale maps those to screen pixels.
    const pivot = new THREE.Group();   // scaled to screen pixels, centred on the scan window
    scene.add(pivot);
    // The CSS animation rotates about the centre of the wand's box, not the scan window — keep that pivot.
    const ec = new THREE.Vector2(VB_W / 2 - CX, (flipY ? 1 : -1) * (VB_H / 2 - CY));
    const rot = new THREE.Group();
    rot.position.set(ec.x, ec.y, 0);
    pivot.add(rot);
    const content = new THREE.Group();
    content.position.set(-ec.x, -ec.y, 0);
    rot.add(content);

    // Modern glass body: a thin pane with a rounded edge, a faint fresnel rim, and gradient outlines that show the depth.
    // Rebuilt only when the radius slider changes.
    const depth = 5, bevel = 4;
    const bodyMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(PRIMARY) }, uAlpha: { value: 1 } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main(){
          vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uAlpha; varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float fres = pow(1.0 - clamp(dot(n, vV), 0.0, 1.0), 2.0);
          vec3 L = normalize(vec3(-0.4, 0.7, 0.8));
          float spec = pow(max(dot(reflect(-L, n), vV), 0.0), 24.0);
          vec3 col = mix(uColor, vec3(1.0), 0.25 + spec * 0.6);
          float a = 0.015 + 0.2 * fres + 0.2 * spec;   // mostly see-through
          gl_FragColor = vec4(col, clamp(a * uAlpha, 0.0, 1.0));
        }`,
    });
    const edgeMat = new LineMaterial({
      linewidth: 2.2, vertexColors: true, transparent: true, opacity: 0.95, resolution: new THREE.Vector2(CW, CH),
    });
    // A thick line is drawn as many overlapping quads with round ends. With any transparency the overlaps blend twice and
    // show up as a string of dots, so only the nearest fragment at each pixel may draw (strict depth test + depth write).
    edgeMat.depthWrite = true;
    edgeMat.depthTest = true;
    edgeMat.depthFunc = THREE.LessDepth;
    const bodyGroup = new THREE.Group();
    content.add(bodyGroup);
    let builtKey = '';
    let strokeStops = WAND_COLORS.primary.map((c) => new THREE.Color(c));
    const addLoop = (pts2: THREE.Vector2[], z: number, closeLoop = true) => {
      const pts = closeLoop ? [...pts2, pts2[0]] : pts2;
      const g = new LineGeometry();
      g.setPositions(pts.flatMap((p) => [p.x, p.y, z]));
      // Gradient stroke across the wand: first colour at the top → middle → last colour at the bottom
      g.setColors(pts.flatMap((p) => {
        const c = strokeColor(strokeStops, (p.x / VB_W + 0.5) * 0.35 + (0.5 - p.y / 640) * 0.65);
        return [c.r, c.g, c.b];
      }));
      const line = new Line2(g, edgeMat);
      line.computeLineDistances();
      bodyGroup.add(line);
    };
    /** The loop without its bottom edge (the straight run along the bottom of the screen), as an open line. */
    const withoutBottomEdge = (pts2: THREE.Vector2[]) => {
      const minY = Math.min(...pts2.map((p) => p.y));
      const isBottom = pts2.map((p) => p.y < minY + 0.6);
      const n = pts2.length;
      const start = pts2.findIndex((_, i) => !isBottom[i] && isBottom[(i + n - 1) % n]);
      if (start < 0) return pts2;
      const open: THREE.Vector2[] = [];
      for (let k = 0; k < n; k++) { const i = (start + k) % n; if (isBottom[i]) break; open.push(pts2[i]); }
      return open;
    };

    const buildBody = (radiusTop: number, radiusBottom: number, bottomLine: boolean, colorName: string, outlineOnly: boolean) => {
      for (const child of bodyGroup.children.splice(0)) (child as THREE.Mesh).geometry.dispose();
      builtKey = `${radiusTop}|${radiusBottom}|${bottomLine}|${colorName}|${outlineOnly}`;
      const stops = WAND_COLORS[colorName] ?? WAND_COLORS.primary;
      strokeStops = stops.map((c) => new THREE.Color(c));
      bodyMat.uniforms.uColor.value.set(stops[1]);
      const shape = buildShape(flipY, radiusTop, radiusBottom);
      let bodyGeo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 14, curveSegments: 48,
      });
      bodyGeo.translate(0, 0, -depth / 2);
      bodyGeo.deleteAttribute('normal');
      bodyGeo.deleteAttribute('uv');
      bodyGeo = mergeVertices(bodyGeo, 1e-3);
      bodyGeo.computeVertexNormals();
      if (!outlineOnly) { const body = new THREE.Mesh(bodyGeo, bodyMat); body.name = 'Wand body'; bodyGroup.add(body); } else bodyGeo.dispose();

      // Outlines kept to a minimum: the front face (silhouette + window) and the back silhouette for a hint of depth.
      // With "Bottom line" off the silhouette is left open along the bottom edge.
      const capZ = depth / 2 + bevel;
      const outer = shape.getSpacedPoints(240).slice(0, -1);
      const holes = shape.holes.map((h) => h.getSpacedPoints(100).slice(0, -1));
      // Outline only: just the front silhouette and window, no body and no back line.
      if (bottomLine) { addLoop(outer, capZ); if (!outlineOnly) addLoop(outer, -capZ); }
      else { const open = withoutBottomEdge(outer); addLoop(open, capZ, false); if (!outlineOnly) addLoop(open, -capZ, false); }
      holes.forEach((h) => addLoop(h, capZ));
    };
    // `stat`: the wand is shown still, without scan guidance — it has its own colour / style / opacity / line width.
    const syncBody = (stat: boolean) => {
      const ds = document.documentElement.dataset;
      const rt = css('--wand-radius-top', WAND_RADIUS_TOP), rb = css('--wand-radius-bottom', WAND_RADIUS_BOTTOM);
      const bl = ds.wandBottom !== 'off';
      const colorKey = stat && ds.staticColor && ds.staticColor !== 'match' ? ds.staticColor : ds.wandColor;
      const color = colorKey && WAND_COLORS[colorKey] ? colorKey : 'primary';
      const styleKey = stat && ds.staticStyle && ds.staticStyle !== 'same' ? ds.staticStyle : ds.wandStyle;
      const outlineOnly = styleKey === 'outline' || styleKey === 'ghost';
      if (`${rt}|${rb}|${bl}|${color}|${outlineOnly}` !== builtKey) buildBody(rt, rb, bl, color, outlineOnly);
      // Opacity and line width apply live; "ghost" is an outline at 60%
      const op = (stat ? css('--wand-static-opacity', css('--wand-opacity', 1)) : css('--wand-opacity', 1)) * (styleKey === 'ghost' ? 0.6 : 1);
      edgeMat.opacity = 0.95 * op;
      edgeMat.linewidth = (stat ? css('--wand-static-stroke', css('--wand-stroke', 2.7)) : css('--wand-stroke', 2.7)) * 0.815;
      bodyMat.uniforms.uAlpha.value = op;
      // Arrows use the chosen preset (default: primary gradient) or match the wand's colour
      const arrowStops = ds.arrowColor === 'match' ? WAND_COLORS[color] : ARROW_COLORS[ds.arrowColor ?? ''] ?? WAND_COLORS.primary;
      arrowMat.uniforms.uC0.value.set(arrowStops[0]);
      arrowMat.uniforms.uC1.value.set(arrowStops[1]);
      arrowMat.uniforms.uC2.value.set(arrowStops[2]);
    };

    // Guidance arrows — bands that wrap around the wand's window and slide along it in the direction of motion.
    // Liquid-glass look: translucent tinted body, bright rim (fresnel), soft specular highlight, fading tail → head.
    const arrowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        uC0: { value: new THREE.Color(WAND_COLORS.primary[0]) },
        uC1: { value: new THREE.Color(WAND_COLORS.primary[1]) },
        uC2: { value: new THREE.Color(WAND_COLORS.primary[2]) },
        uOpacity: { value: 0 },
      },
      vertexShader: `
        attribute float aU; varying float vU; varying vec3 vN; varying vec3 vV;
        void main(){
          vU = aU; vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform float uOpacity;
        varying float vU; varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float fres = pow(1.0 - clamp(dot(n, vV), 0.0, 1.0), 1.8);
          vec3 L = normalize(vec3(-0.4, 0.7, 0.8));
          float spec = pow(max(dot(reflect(-L, n), vV), 0.0), 18.0);
          // Three-stop colour gradient along the arrow (tail → middle → head) and a fade-in from a transparent tail
          vec3 grad3 = vU < 0.5 ? mix(uC0, uC1, vU * 2.0) : mix(uC1, uC2, (vU - 0.5) * 2.0);
          float fade = 0.03 + 0.97 * smoothstep(0.0, 0.85, vU);
          vec3 col = mix(grad3, vec3(1.0), 0.05 + 0.28 * fres) + vec3(spec) * 0.7;
          float alpha = (0.5 + 0.45 * fres + 0.3 * spec) * fade * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }`,
    });
    const ringH = makeRingArrow(118, 46, 'h');
    const ringV = makeRingArrow(150, 46, 'v');
    const meshH = new THREE.Mesh(ringH.geo, arrowMat);
    const meshV = new THREE.Mesh(ringV.geo, arrowMat);
    meshH.name = 'Wand arrow (left / right)';
    meshV.name = 'Wand arrow (up / down)';
    for (const m of [meshH, meshV]) { m.frustumCulled = false; m.visible = false; content.add(m); }

    // "Get closer" arrows — four flat arrows around the scan window that converge on its centre, like a zoom-in cue.
    const flatArrow = makeRingArrow(1e6, 46, 'h', 34);
    flatArrow.bend(1, 0);
    const closerMeshes = [Math.PI, 0, -Math.PI / 2, Math.PI / 2].map((rotZ) => {
      const m = new THREE.Mesh(flatArrow.geo, arrowMat);
      m.rotation.z = rotZ;           // right edge → points left, left → right, top → down, bottom → up
      m.position.z = -20;
      m.frustumCulled = false;
      m.visible = false;
      content.add(m);
      return m;
    });

    // "Get closer 02" arrows — four diagonal arrows from the window's corners aimed at its centre.
    const CORNERS: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const cornerMeshes = CORNERS.map(([sx, sy]) => {
      const m = new THREE.Mesh(flatArrow.geo, arrowMat);
      m.rotation.z = Math.atan2(-sy * 133, -sx * 82); // aimed at the window centre
      m.position.z = -20;
      m.scale.setScalar(0.85);
      m.frustumCulled = false;
      m.visible = false;
      content.add(m);
      return m;
    });

    // "Perspective" arrows (closer 5 / 6) — arrows laid along the depth axis, aimed from the window's corners at a vanishing
    // point deep behind it, so they foreshorten and shrink like road arrows and say "move forward, closer to the model".
    // Long arrows: each one is a lane that runs from near the viewer toward the model, not a short chevron.
    const longArrow = makeRingArrow(1e6, 46, 'h', 170);
    longArrow.bend(1, 0);
    const DEPTH_NEAR = 120, DEPTH_FAR = -700;
    const persMeshes = [0, 1].flatMap(() => CORNERS.map(([sx, sy]) => {
      const from = new THREE.Vector3(sx * 82 * 1.3, sy * 133 * 1.3, DEPTH_NEAR);
      const to = new THREE.Vector3(sx * 82 * 0.45, sy * 133 * 0.45, DEPTH_FAR);
      const d = to.clone().sub(from).normalize();
      const n = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize();   // face the viewer as much as the direction allows
      const m = new THREE.Mesh(longArrow.geo, arrowMat);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, new THREE.Vector3().crossVectors(n, d).normalize(), n));
      m.scale.set(1, 1.5, 1.5);
      m.userData = { from, to };
      m.frustumCulled = false;
      m.visible = false;
      content.add(m);
      return m;
    }));
    const placePers = (m: THREE.Object3D, t: number) => m.position.lerpVectors(m.userData.from, m.userData.to, t);

    // Two independent animations, each with its own clock, motion set and speed (picker → Wand panel).
    const MODES: Record<string, number[]> = { both: [0, 1, 2, 3], tilt: [0, 1], rock: [2, 3] };
    const clocks = { wand: 0, arrow: 0 };
    const cycle = (key: 'wand' | 'arrow', dt: number, mode: string, speed: number) => {
      const list = MODES[mode] ?? MODES.both;
      clocks[key] += dt * speed;
      const c = (clocks[key] / (list.length * 2000)) % 1;
      const k = Math.floor(c * list.length);
      return { phase: list[k], u: c * list.length - k };
    };
    const css = (name: string, def: number) => { const v = parseFloat(document.documentElement.style.getPropertyValue(name)); return Number.isNaN(v) ? def : v; };
    syncBody(false);
    const ease = (x: number) => x * x * (3 - 2 * x);
    const rad = Math.PI / 180;
    // Dev: lets the element picker select the 3D wand (clicking its body or arrows copies the wand's settings)
    const unregisterPick = import.meta.env.DEV
      ? registerPickScene(canvas, scene, camera, {
          label: 'Wand (3D)',
          source: 'src/components/scan-guidance/Wand3D.tsx',
          area: () => document.getElementById('fagwand-main')?.closest('[data-wand-clip]')?.getBoundingClientRect() ?? null,
          ignore: (o) => !!(o as any).isLineSegments2 || !!(o as any).isLine2,
          extra: () => {
            const d = document.documentElement, st = d.style;
            const v = (n: string) => st.getPropertyValue(n).trim();
            return [
              `Wand settings: style ${d.dataset.wandStyle || 'glass'} · color ${d.dataset.wandColor || 'primary'} · motion ${d.dataset.wandMotion || 'both'} · arrow motion ${d.dataset.arrowMotion || 'auto'} · arrows ${d.dataset.wandArrows !== 'off' ? 'on' : 'off'} · bottom line ${d.dataset.wandBottom !== 'off' ? 'on' : 'off'}`,
              `Sliders: top radius ${v('--wand-radius-top') || WAND_RADIUS_TOP} · bottom radius ${v('--wand-radius-bottom') || WAND_RADIUS_BOTTOM} · wand speed ${v('--wand-speed') || 1} · arrow speed ${v('--arrow-speed') || 1} · size ${v('--wand-scale') || 1}`,
            ];
          },
        })
      : () => {};
    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const ds = document.documentElement.dataset;
      // The picker's tab decides which look is shown while its panel is open (so each set can be edited and seen on its own);
      // with the panel closed the app decides: guidance off → the still wand with its own look and no arrows.
      const view = ds.wandView;
      const stat = view === 'static' ? true : view === 'guided' ? false : !animateRef.current;
      syncBody(stat);

      const el = document.getElementById('fagwand-main');
      if (el) {
        const r = el.getBoundingClientRect();
        const s = Math.min(r.width / VB_W, r.height / VB_H);
        if (s > 0) pivot.scale.setScalar(s);
        const ox = (r.width - VB_W * s) / 2, oy = (r.height - VB_H * s) / 2;
        canvas.style.left = r.left + ox + CX * s - CW / 2 + 'px';
        canvas.style.top = r.top + oy + (flipY ? VB_H - CY : CY) * s - CH / 2 + 'px';
        clipToViewer(canvas, el, CW, CH);   // never paint over the header or tabs
      }

      // Wand animation — same keyframes as before: out to the peak and back, ease-in-out, 2s per phase.
      const live = animateRef.current && view !== 'static';
      if (!live) { clocks.wand = 0; clocks.arrow = 0; }   // the next animation starts from the beginning
      const arrowsOn = arrowsRef.current && live;
      const wandMode = live ? ds.wandMotion || 'both' : 'still';
      // Both clocks always run, so the arrows stay in step with the wand unless you change one's speed.
      const wandStep = cycle('wand', dt, wandMode === 'still' ? 'both' : wandMode, css('--wand-speed', 1));
      // Arrows follow the wand's motion unless set separately: tilt only → left/right, rock only → up/down.
      const arrowChoice = ds.arrowMotion && ds.arrowMotion !== 'auto' ? ds.arrowMotion : wandMode === 'still' ? 'both' : wandMode;
      const arrowStep = cycle('arrow', dt, arrowChoice, css('--arrow-speed', 1));
      const CLOSER_MS = 3200, CLOSER2_MS = 4200, CLOSER3_MS = 3600, CLOSER4_MS = 3000, TUNNEL_MS = 2600;
      const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
      if (wandMode === 'still' || wandMode === 'closer6' || wandMode === 'closer7') {
        // Still pose — closer 6 / 7 keep the wand's size and place fixed; only their arrows say "closer"
        rot.rotation.set(0, 0, 0);
        rot.position.set(ec.x, ec.y, 0);
      } else if (wandMode === 'closer' || wandMode === 'closer5') {
        // Get closer: the wand pushes forward, away from the viewer toward the model (so it shrinks with perspective),
        // holds for a beat, then eases back.
        const c = (clocks.wand / CLOSER_MS) % 1;
        const a = c < 0.6 ? ease(c / 0.6) : c < 0.72 ? 1 : ease(1 - (c - 0.72) / 0.28);
        rot.rotation.set(0, 0, 0);
        rot.position.set(ec.x, ec.y, -CLOSER_DEPTH * a);
      } else if (wandMode === 'closer3') {
        // Get closer 03 — dive: a fast first push, a slower second push that overshoots deeper while the top leans in, hold, ease back.
        const c = (clocks.wand / CLOSER3_MS) % 1;
        const a = c < 0.25 ? 0.7 * easeOut(c / 0.25) : c < 0.5 ? 0.7 + 0.3 * ease((c - 0.25) / 0.25) : c < 0.72 ? 1 : ease(1 - (c - 0.72) / 0.28);
        rot.rotation.set(-14 * a * rad, 0, 0);
        rot.position.set(ec.x, ec.y, -CLOSER_DEPTH * 1.2 * a);
      } else if (wandMode === 'closer4') {
        // Get closer 04 — taps: three quick, shallow pushes toward the model, then a rest.
        const c = (clocks.wand / CLOSER4_MS) % 1;
        const a = c < 0.75 ? 0.5 * Math.sin(Math.PI * ((c % 0.25) / 0.25)) : 0;
        rot.rotation.set(0, 0, 0);
        rot.position.set(ec.x, ec.y, -CLOSER_DEPTH * a);
      } else if (wandMode === 'closer2') {
        // Get closer 02: two steps toward the model — step, pause, step again — leaning in a little, then back.
        const c = (clocks.wand / CLOSER2_MS) % 1;
        const a = c < 0.2 ? 0.5 * ease(c / 0.2) : c < 0.3 ? 0.5 : c < 0.5 ? 0.5 + 0.5 * ease((c - 0.3) / 0.2) : c < 0.72 ? 1 : ease(1 - (c - 0.72) / 0.28);
        rot.rotation.set(-10 * a * rad, 0, 0);          // top leans away from the viewer, toward the model
        rot.position.set(ec.x, ec.y, -CLOSER_DEPTH * a);
      } else {
        const { phase, u } = wandStep;
        const a = u < 0.5 ? ease(u * 2) : ease(2 - u * 2);
        rot.rotation.set(
          phase === 2 ? MAX_X * a * rad : phase === 3 ? -MAX_X * a * rad : 0,
          phase === 0 ? -MAX_Y * a * rad : phase === 1 ? MAX_Y * a * rad : 0,
          0,
        );
        rot.position.set(ec.x, ec.y + (phase < 2 ? LIFT_Y : LIFT_X) * VB_H * a, 0);
      }

      // Arrow animation — its own clock: the band slides along the wand and fades in and out.
      meshH.visible = meshV.visible = false;
      closerMeshes.forEach((m) => { m.visible = false; });
      cornerMeshes.forEach((m) => { m.visible = false; });
      persMeshes.forEach((m) => { m.visible = false; });
      if (arrowsOn && arrowChoice === 'closer5') {
        // Perspective arrows slide into the distance while the wand pushes in, then fade as it holds and returns.
        const c = (clocks.arrow / CLOSER_MS) % 1;
        const p = Math.min(c / 0.6, 1);
        const fade = Math.min(1, c * 8) * (c < 0.6 ? 1 : Math.max(0, (0.75 - c) / 0.15));
        persMeshes.slice(0, 4).forEach((m) => { placePers(m, 0.02 + 0.4 * easeOut(p)); m.scale.set(1, 1.5, 1.5); m.visible = true; });
        arrowMat.uniforms.uOpacity.value = fade;
      } else if (arrowsOn && arrowChoice === 'closer6') {
        // Tunnel: two waves of perspective arrows keep flowing toward the vanishing point; each grows in, then shrinks away.
        const base = clocks.arrow / TUNNEL_MS;
        persMeshes.forEach((m, i) => {
          const ph = (base + (i < 4 ? 0 : 0.5)) % 1;
          placePers(m, 0.02 + 0.45 * ph);
          const g = 0.3 + 0.7 * Math.sin(Math.PI * ph);
          m.scale.set(1, 1.5 * g, 1.5 * g);
          m.visible = true;
        });
        arrowMat.uniforms.uOpacity.value = 0.9;
      } else if (arrowsOn && arrowChoice === 'closer7') {
        // Static: the edge arrows sit still pointing at the window; only a slow fade shows they are live.
        closerMeshes[0].position.set(115, 0, -20); closerMeshes[1].position.set(-115, 0, -20);
        closerMeshes[2].position.set(0, 175, -20); closerMeshes[3].position.set(0, -175, -20);
        closerMeshes.forEach((m) => { m.visible = true; });
        arrowMat.uniforms.uOpacity.value = 0.7 + 0.25 * Math.sin((clocks.arrow / 1800) * Math.PI);
      } else if (arrowsOn && arrowChoice === 'closer3') {
        // Eight arrows — the four edge arrows and the four corner arrows — close in on the window centre together, then fade.
        const c = (clocks.arrow / CLOSER3_MS) % 1;
        const out = easeOut(Math.min(c / 0.5, 1));
        const fade = Math.min(1, c * 8) * (c < 0.5 ? 1 : Math.max(0, (0.65 - c) / 0.15));
        const dx = 150 - 85 * out, dy = 225 - 125 * out, k = 1.9 - 0.95 * out;
        closerMeshes[0].position.set(dx, 0, -20); closerMeshes[1].position.set(-dx, 0, -20);
        closerMeshes[2].position.set(0, dy, -20); closerMeshes[3].position.set(0, -dy, -20);
        closerMeshes.forEach((m) => { m.visible = true; });
        cornerMeshes.forEach((m, i) => { m.position.set(CORNERS[i][0] * 82 * k, CORNERS[i][1] * 133 * k, -20); m.visible = true; });
        arrowMat.uniforms.uOpacity.value = fade;
      } else if (arrowsOn && arrowChoice === 'closer4') {
        // Three short pulses, one per tap: the edge arrows nudge toward the window and fade.
        const c = (clocks.arrow / CLOSER4_MS) % 1;
        if (c < 0.75) {
          const pc = (c % 0.25) / 0.25;
          const out = easeOut(pc);
          const dx = 118 - 38 * out, dy = 178 - 58 * out;
          closerMeshes[0].position.set(dx, 0, -20); closerMeshes[1].position.set(-dx, 0, -20);
          closerMeshes[2].position.set(0, dy, -20); closerMeshes[3].position.set(0, -dy, -20);
          closerMeshes.forEach((m) => { m.visible = true; });
          arrowMat.uniforms.uOpacity.value = Math.sin(Math.PI * pc);
        }
      } else if (arrowsOn && arrowChoice === 'closer2') {
        // Two pulses, one per step: the corner arrows close in on the window centre, the second pulse goes nearer.
        const c = (clocks.arrow / CLOSER2_MS) % 1;
        const first = c < 0.3;
        if (c < 0.55) {
          const pc = first ? c / 0.3 : (c - 0.3) / 0.25;
          const out = 1 - Math.pow(1 - pc, 3);
          const fade = Math.min(1, pc * 6) * (pc > 0.75 ? (1 - pc) * 4 : 1);
          const k = first ? 1.9 - 1.0 * out : 1.5 - 0.85 * out;  // distance factor from centre (1 = window corner)
          cornerMeshes.forEach((m, i) => {
            m.position.x = CORNERS[i][0] * 82 * k;
            m.position.y = CORNERS[i][1] * 133 * k;
            m.visible = true;
          });
          arrowMat.uniforms.uOpacity.value = fade;
        }
      } else if (arrowsOn && arrowChoice === 'closer') {
        // Converge on the window centre while the wand pushes in, then fade as it holds and returns.
        const c = (clocks.arrow / CLOSER_MS) % 1;
        const p = Math.min(c / 0.6, 1);
        const out = 1 - Math.pow(1 - p, 3);
        const fade = Math.min(1, c * 8) * (c < 0.6 ? 1 : Math.max(0, (0.75 - c) / 0.15));
        const dx = 125 - 70 * out, dy = 190 - 95 * out;   // distance from the window centre (its edges are at 82 / 133)
        closerMeshes[0].position.x = dx; closerMeshes[0].position.y = 0;
        closerMeshes[1].position.x = -dx; closerMeshes[1].position.y = 0;
        closerMeshes[2].position.x = 0; closerMeshes[2].position.y = dy;
        closerMeshes[3].position.x = 0; closerMeshes[3].position.y = -dy;
        closerMeshes.forEach((m) => { m.visible = true; });
        arrowMat.uniforms.uOpacity.value = fade;
      } else if (arrowsOn) {
        const { phase, u } = arrowStep;
        const out = 1 - Math.pow(1 - u, 3);
        const fade = Math.max(0, Math.min(Math.min(1, u * 6), u > 0.8 ? (1 - u) * 5 : 1));
        const slide = -45 + 90 * out;
        // phase 0 left, 1 right, 2 down, 3 up
        if (phase < 2) { ringH.bend(phase === 1 ? 1 : -1, (phase === 1 ? 1 : -1) * slide); meshH.visible = true; }
        else { const d = phase === 2 ? -1 : 1; ringV.bend(d, d * slide); meshV.visible = true; } // rock: first phase points down, second up
        arrowMat.uniforms.uOpacity.value = fade;
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      unregisterPick();
      for (const child of bodyGroup.children) (child as THREE.Mesh).geometry.dispose();
      bodyMat.dispose();
      edgeMat.dispose();
      ringH.geo.dispose();
      ringV.geo.dispose();
      flatArrow.geo.dispose();
      longArrow.geo.dispose();
      arrowMat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [flipY]);

  return null;
}
