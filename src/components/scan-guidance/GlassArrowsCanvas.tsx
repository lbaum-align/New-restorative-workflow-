// Three.js glass arrows — curved, tinted-glass 3D arrows that orbit the wand.
// Renders into a fixed-position canvas appended to document.body (portal),
// positioned each frame by reading the wand element's bounding rect.
// Based on glassarrows.md spec.

import { useEffect } from 'react';
import * as THREE from 'three';
import { clipToViewer } from './wandClip';

// ── Geometry helpers ────────────────────────────────────────────────────────

function roundedPolygon(points: number[][], radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p    = points[i];
    const prev = points[(i + n - 1) % n];
    const next = points[(i + 1)     % n];
    const dPrev = Math.hypot(prev[0]-p[0], prev[1]-p[1]);
    const dNext = Math.hypot(next[0]-p[0], next[1]-p[1]);
    const rP = Math.min(radius, dPrev/2);
    const rN = Math.min(radius, dNext/2);
    const inX  = p[0] + (prev[0]-p[0])/dPrev*rP;
    const inY  = p[1] + (prev[1]-p[1])/dPrev*rP;
    const outX = p[0] + (next[0]-p[0])/dNext*rN;
    const outY = p[1] + (next[1]-p[1])/dNext*rN;
    if (i === 0) shape.moveTo(inX, inY); else shape.lineTo(inX, inY);
    shape.quadraticCurveTo(p[0], p[1], outX, outY);
  }
  shape.closePath();
  return shape;
}

function tessellate(positions: Float32Array, maxLen: number): Float32Array {
  const maxSq = maxLen * maxLen;
  const stack: number[][][] = [];
  const out: number[] = [];
  for (let i = 0; i < positions.length; i += 9) {
    stack.push([
      [positions[i],   positions[i+1], positions[i+2]],
      [positions[i+3], positions[i+4], positions[i+5]],
      [positions[i+6], positions[i+7], positions[i+8]],
    ]);
  }
  const dSq = (a: number[], b: number[]) => {
    const x=a[0]-b[0], y=a[1]-b[1], z=a[2]-b[2]; return x*x+y*y+z*z;
  };
  const mid = (a: number[], b: number[]) => [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
  while (stack.length) {
    const [a, b, c] = stack.pop()!;
    const ab=dSq(a,b), bc=dSq(b,c), ca=dSq(c,a);
    const lng = Math.max(ab,bc,ca);
    if (lng <= maxSq) { out.push(...a,...b,...c); continue; }
    if      (lng===ab) { const m=mid(a,b); stack.push([a,m,c],[m,b,c]); }
    else if (lng===bc) { const m=mid(b,c); stack.push([a,b,m],[a,m,c]); }
    else               { const m=mid(c,a); stack.push([a,b,m],[m,b,c]); }
  }
  return new Float32Array(out);
}

function creaseNormals(positions: Float32Array, cosLimit: number): Float32Array {
  const normals = new Float32Array(positions.length);
  const byKey: Record<string, number[][]> = {};
  const faces: number[][] = [];
  const key = (i: number) =>
    `${Math.round(positions[i]*2000)}_${Math.round(positions[i+1]*2000)}_${Math.round(positions[i+2]*2000)}`;

  for (let i = 0; i < positions.length; i += 9) {
    const ux=positions[i+3]-positions[i], uy=positions[i+4]-positions[i+1], uz=positions[i+5]-positions[i+2];
    const vx=positions[i+6]-positions[i], vy=positions[i+7]-positions[i+1], vz=positions[i+8]-positions[i+2];
    const cx=uy*vz-uz*vy, cy=uz*vx-ux*vz, cz=ux*vy-uy*vx;
    const len = Math.hypot(cx,cy,cz)||1;
    const face = [cx,cy,cz, cx/len,cy/len,cz/len];
    faces.push(face);
    for (let j = 0; j < 9; j += 3) { const k=key(i+j); (byKey[k]||(byKey[k]=[])).push(face); }
  }
  for (let i = 0; i < positions.length; i += 3) {
    const own = faces[Math.floor(i/9)];
    let x=0,y=0,z=0;
    for (const f of (byKey[key(i)]||[])) {
      if (f[3]*own[3]+f[4]*own[4]+f[5]*own[5] > cosLimit) { x+=f[0]; y+=f[1]; z+=f[2]; }
    }
    const len=Math.hypot(x,y,z)||1;
    normals[i]=x/len; normals[i+1]=y/len; normals[i+2]=z/len;
  }
  return normals;
}

function buildArrowGeometry(roundness: number): THREE.BufferGeometry {
  const cr  = 0.01 + roundness * 0.014;
  const bvl = 0.012 + roundness * 0.006;
  const sh  = 0.62 - bvl;
  const hh  = 1.05 - bvl;

  const shape = roundedPolygon([
    [bvl,-sh],[0.95,-sh],[0.95,-hh],
    [1.9, 0],
    [0.95, hh],[0.95, sh],[bvl, sh],
  ], cr);

  let geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3 - 2*bvl,
    bevelEnabled: true,
    bevelSize: bvl, bevelThickness: bvl,
    bevelSegments: 4, curveSegments: 8,
  });
  if (geo.index) geo = geo.toNonIndexed();
  geo.translate(0, 0, bvl);

  const pos = tessellate(geo.attributes.position.array as Float32Array, 0.12);
  geo.dispose();

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal',   new THREE.BufferAttribute(creaseNormals(pos, 0.9), 3));
  return out;
}

// ── Shaders ─────────────────────────────────────────────────────────────────

const vertexShader = /* glsl */`
  uniform float uCurve;
  uniform float uShift;
  uniform float uWidth;
  uniform float uDepth;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 p = position;
    p.y *= uWidth;
    p.z *= uDepth;
    vec3 n = normalize(vec3(normal.x, normal.y / uWidth, normal.z / uDepth));

    float s = position.x + uShift;
    if (abs(uCurve) > 0.0001) {
      float radius = 1.0 / uCurve;
      float theta  = s * uCurve;
      float rho    = radius + p.z;
      float c = cos(theta);
      float si = sin(theta);
      p.x = rho * si;
      p.z = rho * c - radius;
      n   = vec3(n.x * c + n.z * si, n.y, -n.x * si + n.z * c);
    } else {
      p.x = s;
    }

    vNormal       = normalize(normalMatrix * n);
    vec4 mv       = modelViewMatrix * vec4(p, 1.0);
    vViewPosition = mv.xyz;
    gl_Position   = projectionMatrix * mv;
  }
`;

// Simplified glass (no refraction) — rim light + highlights still read as glass.
const fragmentShader = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  uniform vec3  uColor;
  uniform float uOpacity;
  uniform float uTint;

  void main() {
    vec3  n       = normalize(vNormal);
    vec3  v       = normalize(-vViewPosition);
    float facing  = clamp(abs(dot(n, v)), 0.0, 1.0);
    float fresnel = pow(1.0 - facing, 2.5);

    vec3  body  = mix(uColor, vec3(1.0), 0.2);
    float alpha = uTint + 0.15;

    vec3  h1            = normalize(normalize(vec3(-0.4, 0.6, 0.7)) + v);
    vec3  h2            = normalize(normalize(vec3( 0.5,-0.6, 0.6)) + v);
    float highlight     = pow(max(dot(n, h1), 0.0), 70.0);
    float softHighlight = pow(max(dot(n, h2), 0.0), 28.0) * 0.3;

    vec3 color = body
      + vec3(1.0) * (highlight * 0.9 + softHighlight)
      + mix(uColor, vec3(1.0), 0.65) * fresnel * 0.75;
    alpha = clamp(alpha + fresnel * 0.5 + highlight, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

// ── Arrow config ─────────────────────────────────────────────────────────────

// 4 phases in order: left (tilt), right (tilt), up (rock forward), down (rock backward)
const PHASES = [
  { angle: Math.PI },       // left
  { angle: 0 },             // right
  { angle: Math.PI / 2 },   // up
  { angle: -Math.PI / 2 },  // down
];

// Canvas dimensions — centered on the wand in the viewport.
const CW = 800;
const CH = 500;

// Camera constants used for converting px → scene units.
const CAM_FOV = 50;
const CAM_Z   = 8;

// ── Component ────────────────────────────────────────────────────────────────

export default function GlassArrowsCanvas({ variant: _variant }: { variant: 'tilt3d' | 'rock3d' }) {
  useEffect(() => {
    // Create an overlay canvas appended directly to body so it is outside
    // all CSS 3D transform contexts.
    const canvas = document.createElement('canvas');
    canvas.style.position      = 'fixed';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex        = '200';
    canvas.style.width         = CW + 'px';
    canvas.style.height        = CH + 'px';
    document.body.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(CW, CH, false);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAM_FOV, CW / CH, 0.1, 100);
    camera.position.set(0, 0, CAM_Z);
    camera.lookAt(0, 0, 0);

    const geometry = buildArrowGeometry(0.5);

    const arrowState = { dynamicStart: 1.5, travel: 0.95 };

    const pivot = new THREE.Group();
    pivot.position.z = 0.15;
    scene.add(pivot);

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor:   { value: new THREE.Color(0x009ACE) },
        uCurve:   { value: 1.2 },   // curved glass arrow
        uWidth:   { value: 0.65 },
        uDepth:   { value: 0.1 },
        uTint:    { value: 0.45 },
        uShift:   { value: arrowState.dynamicStart },
        uOpacity: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    pivot.add(mesh);

    // 8s total: 4 phases × 2s each — left, right (tilt), up, down (rock)
    const startTime = performance.now();
    const ANIM_PERIOD_MS = 8000;
    let last = performance.now();
    let rafId = 0;

    const halfFovRad  = (CAM_FOV * Math.PI / 180) / 2;
    const visHalfH    = CAM_Z * Math.tan(halfFovRad);
    const visHalfW    = visHalfH * (CW / CH);
    const unitsPerPx  = visHalfW / (CW / 2);

    function frame(now: number) {
      last = now;

      const wandEl = document.getElementById('fagwand-main');
      if (wandEl) {
        const r  = wandEl.getBoundingClientRect();
        const cx = r.left + r.width  / 2;
        // Center on the wand's screen rectangle (70.7% from element top when flipped), not the element center
        const cy = r.top  + r.height * 0.707;
        canvas.style.left = (cx - CW / 2) + 'px';
        canvas.style.top  = (cy - CH / 2) + 'px';
        clipToViewer(canvas, wandEl, CW, CH);   // never paint over the header or tabs

        arrowState.dynamicStart = (wandEl.offsetWidth / 2 + 8) * unitsPerPx;
      }

      const masterPhase = ((now - startTime) / ANIM_PERIOD_MS) % 1;
      const phaseIndex  = Math.floor(masterPhase * 4);      // 0-3
      const localT      = (masterPhase * 4) - phaseIndex;   // 0→1 within phase

      pivot.rotation.z = PHASES[phaseIndex].angle;
      mesh.visible = true;

      const easeOut = 1 - Math.pow(1 - localT, 3);
      material.uniforms.uShift.value   = arrowState.dynamicStart + arrowState.travel * easeOut;
      const fadeIn  = Math.min(1, localT * 6);
      const fadeOut = localT > 0.8 ? (1 - localT) * 5 : 1;
      material.uniforms.uOpacity.value = Math.max(0, Math.min(fadeIn, fadeOut));

      renderer.clear();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, []);

  return null;
}
