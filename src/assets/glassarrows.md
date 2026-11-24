# Glass guidance arrows (three.js)

Animated 3D arrows in a liquid-glass style, tinted with the primary color `#009ACE`. They curve around the model, move outward one direction at a time, and refract whatever is behind them.

This guide has the full working code, a settings reference, an explanation of how each part works, and steps for moving it into an existing project.

**Contents**

1. [Quick start](#1-quick-start)
2. [Full code](#2-full-code)
3. [Settings reference](#3-settings-reference)
4. [How it works](#4-how-it-works)
5. [Adding it to an existing three.js scene](#5-adding-it-to-an-existing-threejs-scene)
6. [Using a newer three.js (npm)](#6-using-a-newer-threejs-npm)
7. [Simpler variants](#7-simpler-variants)
8. [Gotchas and performance](#8-gotchas-and-performance)
9. [Notes for a non-three.js engine](#9-notes-for-a-non-threejs-engine)

---

## 1. Quick start

1. Create a file called `glass-arrows-demo.html`.
2. Paste the whole code block from [section 2](#2-full-code) into it.
3. Open it in a browser. In VS Code, the Live Server extension works well, but double-clicking the file is enough.

You need an internet connection the first time, because three.js loads from a CDN. There is nothing to install.

To change the look, edit the `SETTINGS` object at the top of the script and refresh.

---

## 2. Full code

A single self-contained HTML file. The placeholder "teeth" and frame are demo content only; everything else is the arrow system.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Glass guidance arrows</title>
<style>
  html, body { margin: 0; height: 100%; background: #e9eef3; }
  canvas { display: block; width: 100%; height: 100%; }
</style>
</head>
<body>
<canvas id="view"></canvas>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
// =====================================================================
// 1. SETTINGS: edit these and refresh
// =====================================================================
const SETTINGS = {
  color: 0x009ACE,     // primary color
  sequence: 'one',     // 'one' = one direction at a time, 'all' = all together
  roundness: 2,        // 0 (hard cut) to 10 (pillowy)
  tint: 0.5,           // 0.2 (clear glass) to 0.9 (mostly solid color)
  refraction: 5,       // 0 (none) to 10 (strong edge lensing)
  curve: 0.3,          // 0 (flat) to 0.5 (strongly wrapped around the model)
  width: 0.65,         // shaft and head width multiplier
  depth: 0.6,          // thickness multiplier
  speed: 1,            // animation speed multiplier
  travel: 0.5,         // how far each arrow moves outward, in scene units
  loopSeconds: 1.8,    // duration of one arrow's move at speed 1
  // One entry per arrow. angle = direction it points, start = distance
  // from the center where its tail begins.
  directions: [
    { angle: Math.PI,      start: 0.75 },  // left
    { angle: 0,            start: 0.75 },  // right
    { angle: Math.PI / 2,  start: 1.0 },   // up
    { angle: -Math.PI / 2, start: 1.0 }    // down
  ]
};

// =====================================================================
// 2. RENDERER, SCENES, CAMERA
// =====================================================================
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.autoClear = false;          // we clear manually because we render in passes
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();     // the model lives here
const overlay = new THREE.Scene();   // the arrows live here and draw on top

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, -4.6, 12.2);
camera.lookAt(0, 0, -0.2);

// =====================================================================
// 3. DEMO CONTENT: replace with your own model
// =====================================================================
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 0.6);
sun.position.set(2, 3, 6);
scene.add(sun);

const toothMaterial = new THREE.MeshStandardMaterial({ color: 0xd9c8ad, roughness: 0.75 });
[[0.08, 1.05, 0.5], [0.04, 0.2, 0.6], [-0.12, -0.85, 0.75]].forEach(([x, y, radius]) => {
  const tooth = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), toothMaterial);
  tooth.position.set(x, y, 0);
  tooth.scale.z = 0.55;
  scene.add(tooth);
});

function addFrame(halfWidth, halfHeight, radius) {
  const points = roundedPolygon(
    [[-halfWidth, -halfHeight], [halfWidth, -halfHeight], [halfWidth, halfHeight], [-halfWidth, halfHeight]],
    radius
  ).getPoints(16);
  const line = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: SETTINGS.color, transparent: true, opacity: 0.9 })
  );
  line.position.z = 0.42;
  scene.add(line);
}
addFrame(1.35, 2.0, 0.35);
addFrame(1.1, 1.7, 0.04);

// =====================================================================
// 4. ARROW GEOMETRY
// =====================================================================

// A closed 2D shape through the given points, with each corner rounded.
function roundedPolygon(points, radius) {
  const shape = new THREE.Shape();
  const count = points.length;
  for (let i = 0; i < count; i++) {
    const p = points[i];
    const prev = points[(i + count - 1) % count];
    const next = points[(i + 1) % count];
    const dPrev = Math.hypot(prev[0] - p[0], prev[1] - p[1]);
    const dNext = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const rPrev = Math.min(radius, dPrev / 2);
    const rNext = Math.min(radius, dNext / 2);
    const inX = p[0] + (prev[0] - p[0]) / dPrev * rPrev;
    const inY = p[1] + (prev[1] - p[1]) / dPrev * rPrev;
    const outX = p[0] + (next[0] - p[0]) / dNext * rNext;
    const outY = p[1] + (next[1] - p[1]) / dNext * rNext;
    if (i === 0) shape.moveTo(inX, inY); else shape.lineTo(inX, inY);
    shape.quadraticCurveTo(p[0], p[1], outX, outY);
  }
  shape.closePath();
  return shape;
}

// Split triangles until no edge is longer than maxLength.
// The bend happens per vertex, so the mesh needs many small triangles.
function tessellate(positions, maxLength) {
  const maxSq = maxLength * maxLength;
  const stack = [];
  const out = [];
  for (let i = 0; i < positions.length; i += 9) {
    stack.push([
      [positions[i],     positions[i + 1], positions[i + 2]],
      [positions[i + 3], positions[i + 4], positions[i + 5]],
      [positions[i + 6], positions[i + 7], positions[i + 8]]
    ]);
  }
  const distSq = (p, q) => {
    const x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2];
    return x * x + y * y + z * z;
  };
  const midpoint = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  while (stack.length) {
    const [a, b, c] = stack.pop();
    const ab = distSq(a, b), bc = distSq(b, c), ca = distSq(c, a);
    const longest = Math.max(ab, bc, ca);
    if (longest <= maxSq) {
      out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    } else if (longest === ab) {
      const m = midpoint(a, b); stack.push([a, m, c], [m, b, c]);
    } else if (longest === bc) {
      const m = midpoint(b, c); stack.push([a, b, m], [a, m, c]);
    } else {
      const m = midpoint(c, a); stack.push([a, b, m], [m, b, c]);
    }
  }
  return new Float32Array(out);
}

// Smooth normals across faces that meet at a shallow angle, and keep
// hard edges where the angle is sharper than the limit.
function creaseNormals(positions, cosLimit) {
  const normals = new Float32Array(positions.length);
  const facesAtPoint = {};
  const faces = [];
  const key = (i) =>
    Math.round(positions[i] * 2000) + '_' +
    Math.round(positions[i + 1] * 2000) + '_' +
    Math.round(positions[i + 2] * 2000);

  for (let i = 0; i < positions.length; i += 9) {
    const ux = positions[i + 3] - positions[i];
    const uy = positions[i + 4] - positions[i + 1];
    const uz = positions[i + 5] - positions[i + 2];
    const vx = positions[i + 6] - positions[i];
    const vy = positions[i + 7] - positions[i + 1];
    const vz = positions[i + 8] - positions[i + 2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const length = Math.hypot(cx, cy, cz) || 1;
    // [area-weighted normal, unit normal]
    const face = [cx, cy, cz, cx / length, cy / length, cz / length];
    faces.push(face);
    for (let j = 0; j < 9; j += 3) {
      const k = key(i + j);
      (facesAtPoint[k] || (facesAtPoint[k] = [])).push(face);
    }
  }

  for (let i = 0; i < positions.length; i += 3) {
    const own = faces[Math.floor(i / 9)];
    const neighbours = facesAtPoint[key(i)];
    let x = 0, y = 0, z = 0;
    for (const f of neighbours) {
      if (f[3] * own[3] + f[4] * own[4] + f[5] * own[5] > cosLimit) {
        x += f[0]; y += f[1]; z += f[2];
      }
    }
    const length = Math.hypot(x, y, z) || 1;
    normals[i] = x / length;
    normals[i + 1] = y / length;
    normals[i + 2] = z / length;
  }
  return normals;
}

// Build the arrow mesh. It points along +X with its tail at x = 0.
function buildArrowGeometry(roundness) {
  const cornerRadius = 0.01 + roundness * 0.014;
  const bevel = 0.012 + roundness * 0.006;
  const shaftHalf = 0.35 - bevel;    // half the shaft width
  const headHalf = 0.69 - bevel;     // half the head width

  const shape = roundedPolygon([
    [bevel, -shaftHalf], [0.95, -shaftHalf], [0.95, -headHalf],
    [1.7, 0],
    [0.95, headHalf], [0.95, shaftHalf], [bevel, shaftHalf]
  ], cornerRadius);

  let extruded = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3 - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 8
  });
  if (extruded.index) extruded = extruded.toNonIndexed();
  extruded.translate(0, 0, bevel);

  const positions = tessellate(extruded.attributes.position.array, 0.12);
  extruded.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(creaseNormals(positions, 0.9), 3));
  return geometry;
}

// =====================================================================
// 5. SHADERS
// =====================================================================

// Vertex shader: scales width and depth, then wraps the arrow onto an arc.
const vertexShader = `
  uniform float uCurve;   // curvature = 1 / radius. 0 means flat.
  uniform float uShift;   // distance of the tail from the center, animated
  uniform float uWidth;
  uniform float uDepth;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 p = position;
    p.y *= uWidth;
    p.z *= uDepth;
    vec3 n = normalize(vec3(normal.x, normal.y / uWidth, normal.z / uDepth));

    float s = position.x + uShift;          // distance along the arc
    if (abs(uCurve) > 0.0001) {
      float radius = 1.0 / uCurve;
      float theta = s * uCurve;
      float rho = radius + p.z;
      float c = cos(theta);
      float si = sin(theta);
      p.x = rho * si;
      p.z = rho * c - radius;
      n = vec3(n.x * c + n.z * si, n.y, -n.x * si + n.z * c);
    } else {
      p.x = s;
    }

    vNormal = normalize(normalMatrix * n);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vViewPosition = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

// Fragment shader: tinted glass with edge refraction, rim light and highlights.
const fragmentShader = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform sampler2D uScene;     // the scene rendered without the arrows
  uniform vec2 uResolution;     // drawing buffer size in pixels
  uniform float uRefraction;
  uniform float uTint;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(-vViewPosition);
    float facing = clamp(abs(dot(n, v)), 0.0, 1.0);
    float fresnel = pow(1.0 - facing, 2.5);          // strong at grazing edges

    // Refraction: look up the scene behind, offset by the surface angle.
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec2 offset = n.xy * uRefraction * (0.3 + fresnel);
    vec4 behind = texture2D(uScene, uv - offset);
    float r = texture2D(uScene, uv - offset * 1.2).r;  // slight color split
    float b = texture2D(uScene, uv - offset * 0.8).b;
    vec3 refracted = vec3(r, behind.g, b);

    // Body: scene seen through tinted glass. Where nothing is behind
    // the arrow, fall back to a light tint with partial transparency.
    vec3 body = mix(refracted, uColor, uTint);
    body = mix(mix(uColor, vec3(1.0), 0.2), body, behind.a);
    float alpha = mix(uTint + 0.15, 1.0, behind.a);

    // Two fixed highlights and a rim light.
    vec3 h1 = normalize(normalize(vec3(-0.4, 0.6, 0.7)) + v);
    vec3 h2 = normalize(normalize(vec3(0.5, -0.6, 0.6)) + v);
    float highlight = pow(max(dot(n, h1), 0.0), 70.0);
    float softHighlight = pow(max(dot(n, h2), 0.0), 28.0) * 0.3;

    vec3 color = body
      + vec3(1.0) * (highlight * 0.9 + softHighlight)
      + mix(uColor, vec3(1.0), 0.65) * fresnel * 0.75;
    alpha = clamp(alpha + fresnel * 0.5 + highlight, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha * uOpacity);
  }
`;

// =====================================================================
// 6. CREATE THE ARROWS
// =====================================================================
const sceneTarget = new THREE.WebGLRenderTarget(4, 4);   // resized below

// Uniforms shared by all arrows.
const shared = {
  uColor: { value: new THREE.Color(SETTINGS.color) },
  uCurve: { value: SETTINGS.curve },
  uWidth: { value: SETTINGS.width },
  uDepth: { value: SETTINGS.depth },
  uTint: { value: SETTINGS.tint },
  uRefraction: { value: SETTINGS.refraction * 0.008 },
  uScene: { value: sceneTarget.texture },
  uResolution: { value: new THREE.Vector2(4, 4) }
};

const arrowGeometry = buildArrowGeometry(SETTINGS.roundness);

const arrows = SETTINGS.directions.map((direction) => {
  const pivot = new THREE.Group();
  pivot.rotation.z = direction.angle;   // which way this arrow points
  pivot.position.z = 0.45;              // lift slightly above the model
  overlay.add(pivot);

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: Object.assign({}, shared, {
      uShift: { value: direction.start },
      uOpacity: { value: 0 }
    })
  });

  const mesh = new THREE.Mesh(arrowGeometry, material);
  mesh.frustumCulled = false;   // the shader moves vertices, so skip culling
  pivot.add(mesh);
  return { mesh, material, start: direction.start };
});

// =====================================================================
// 7. RESIZE
// =====================================================================
const bufferSize = new THREE.Vector2();
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(bufferSize);
  sceneTarget.setSize(bufferSize.x, bufferSize.y);
  shared.uResolution.value.copy(bufferSize);
}
window.addEventListener('resize', resize);
resize();

// =====================================================================
// 8. ANIMATION LOOP
// =====================================================================
let cycle = 0;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  cycle = (cycle + dt * SETTINGS.speed / SETTINGS.loopSeconds) % arrows.length;

  arrows.forEach((arrow, index) => {
    // t runs 0 to 1 while this arrow is active, and is -1 while it waits.
    let t;
    if (SETTINGS.sequence === 'all') {
      t = cycle % 1;
    } else {
      t = cycle - index;
      if (t < 0 || t >= 1) t = -1;
    }
    if (t < 0) { arrow.mesh.visible = false; return; }
    arrow.mesh.visible = true;

    const easeOut = 1 - Math.pow(1 - t, 3);
    const fadeInOut = Math.min(1, t * 4) * (1 - Math.max(0, (t - 0.6) / 0.4));
    arrow.material.uniforms.uShift.value = arrow.start + SETTINGS.travel * easeOut;
    arrow.material.uniforms.uOpacity.value = fadeInOut;
  });

  // Pass 1: the scene into a texture, for the glass to refract.
  renderer.setRenderTarget(sceneTarget);
  renderer.clear();
  renderer.render(scene, camera);

  // Pass 2: the scene to the screen.
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(scene, camera);

  // Pass 3: the arrows on top. Clearing depth keeps them above the model.
  renderer.clearDepth();
  renderer.render(overlay, camera);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script>
</body>
</html>
```

---

## 3. Settings reference

All of these live in the `SETTINGS` object at the top of the script.

| Setting | Range | Default | What it does |
|---|---|---|---|
| `color` | any hex | `0x009ACE` | Glass tint and frame color |
| `sequence` | `'one'` or `'all'` | `'one'` | One direction at a time, or all arrows together |
| `roundness` | 0 to 10 | 2 | Corner radius and edge bevel. 0 is hard cut, 10 is pillowy |
| `tint` | 0.2 to 0.9 | 0.5 | Amount of primary color versus clear glass |
| `refraction` | 0 to 10 | 5 | How strongly the edges bend the scene behind. 0 turns it off |
| `curve` | 0 to 0.5 | 0.3 | How much the arrow wraps around the model. 0 is flat |
| `width` | 0.3 to 1 | 0.65 | Shaft and head width |
| `depth` | 0.2 to 1.2 | 0.6 | Thickness of the glass |
| `speed` | 0.3 to 3 | 1 | Animation speed multiplier |
| `travel` | 0 to 0.8 | 0.5 | Distance each arrow moves outward |
| `loopSeconds` | any | 1.8 | Duration of one arrow's move at speed 1 |
| `directions` | list | 4 entries | One entry per arrow: `angle` it points, and `start` distance from center |

**Showing a single direction.** For real guidance you usually want only the arrow the user should follow. Keep one entry in `directions`, for example only the "left" one, and it will loop on its own.

**Changing a setting while running.** `roundness` rebuilds the geometry, so call `buildArrowGeometry()` again and assign the result to every `arrow.mesh.geometry`. Every other look setting is a shader uniform: set `shared.uCurve.value`, `shared.uTint.value` and so on, and the change shows on the next frame.

---

## 4. How it works

### Shape

`buildArrowGeometry()` draws a flat arrow outline with rounded corners (`roundedPolygon`), then gives it thickness with `THREE.ExtrudeGeometry`. The bevel on the extrusion creates the angled edge that catches light.

### Tessellation

An extruded shape has only a few large triangles on its flat faces. The bend moves each vertex, so large triangles would stay flat and the curve would look broken. `tessellate()` splits every triangle until no edge is longer than 0.12 units.

### Normals

`creaseNormals()` averages the surface direction across faces that meet at a shallow angle (the bevel), and keeps a hard break where faces meet sharply (the flat top against the side). This gives a smooth highlight on the edge without making the whole arrow look soft.

### Bend (vertex shader)

Each vertex is wrapped onto a circle. Its distance along the arrow becomes an angle around the circle, and `uCurve` is 1 divided by the circle's radius. `uShift` is the distance of the arrow's tail from the center, so animating `uShift` moves the arrow along the arc instead of in a straight line.

### Glass (fragment shader)

Four things are combined:

- **Refraction.** The scene without arrows is available as a texture. Each pixel of the arrow samples that texture at a position offset by the surface angle, which bends the image behind it. Red and blue are sampled at slightly different offsets for a subtle color split.
- **Tint.** The refracted image is mixed with the primary color by `uTint`.
- **Rim light.** Surfaces seen at a grazing angle are brightened toward white (the "fresnel" term), which outlines the shape.
- **Highlights.** Two fixed light directions give one sharp and one soft glossy spot.

### Render passes

Each frame renders three times:

1. The scene into an off-screen texture. This is what the glass refracts.
2. The scene to the screen.
3. The arrows on top. Depth is cleared first so the arrows are never hidden by the model.

### Animation

`cycle` counts up continuously. In `'one'` mode each arrow owns one unit of the cycle; within it, `t` goes from 0 to 1. The arrow eases outward (`easeOut`) while fading in quickly and out slowly (`fadeInOut`).

---

## 5. Adding it to an existing three.js scene

1. **Copy the helpers and shaders**: `roundedPolygon`, `tessellate`, `creaseNormals`, `buildArrowGeometry`, `vertexShader` and `fragmentShader` (sections 4 and 5 of the code).
2. **Copy the arrow setup**: section 6 of the code. Keep `overlay` as a separate `THREE.Scene`; use your existing scene in place of `scene`.
3. **Delete the demo content**: section 3 of the code (lights, placeholder teeth, frame).
4. **Match the size of your model.** The demo model is about 2.5 units wide and 4 units tall. Wrap the arrow pivots in one parent group and scale and position that group to fit your model:

   ```js
   const arrowRoot = new THREE.Group();
   arrowRoot.position.copy(modelCenter);
   arrowRoot.scale.setScalar(modelSize / 4);   // 4 = demo model height
   overlay.add(arrowRoot);
   // then add each pivot to arrowRoot instead of overlay
   ```

5. **Match the orientation.** The arrows lie in the XY plane and bend toward negative Z. Rotate `arrowRoot` so that plane faces the camera side of your model.
6. **Replace your render call** with the three passes from section 8 of the code, and set `renderer.autoClear = false`.
7. **Keep the render target in sync on resize**: call `sceneTarget.setSize()` and update `uResolution` with the drawing buffer size, as in section 7 of the code.
8. **Call the animation update every frame** before rendering: the `arrows.forEach(...)` block.

---

## 6. Using a newer three.js (npm)

The code above was run against three.js r128, loaded from a CDN. The notes below are the adjustments I expect a current npm version to need. I have not run them, so treat this section as a starting point and verify it.

- **Import as a module** instead of the script tag:

  ```js
  import * as THREE from 'three';
  ```

- **Color output.** Recent versions manage color spaces automatically for built-in materials but not for a custom `ShaderMaterial`. Add this as the last line inside `main()` in the fragment shader, after `gl_FragColor` is set:

  ```glsl
  #include <colorspace_fragment>
  ```

  Without it the arrows will likely look darker than `#009ACE`.

- **Everything else** (`ExtrudeGeometry`, `WebGLRenderTarget`, `ShaderMaterial`, the render passes) uses long-standing APIs and should work unchanged.

---

## 7. Simpler variants

**Tinted glass without refraction.** Set `refraction: 0`. You can then also delete pass 1 and the `sceneTarget`, and in the fragment shader replace the refraction block with a fixed body color:

```glsl
vec3 body = mix(uColor, vec3(1.0), 0.2);
float alpha = uTint + 0.15;
```

This is the cheapest version that still reads as glass, because the rim light and highlights carry most of the look.

**Solid color, no glass.** Replace the whole fragment shader body with:

```glsl
float shade = mix(0.78, 1.0, abs(normalize(vNormal).z));
gl_FragColor = vec4(uColor * shade, uOpacity);
```

**Flat arrows.** Set `curve: 0`.

**Softer or sharper.** `roundness: 0` gives hard-cut edges; `roundness: 9` gives the earlier pillowy look. If a low roundness looks too flat, raise `depth` a little.

---

## 8. Gotchas and performance

- **`frustumCulled = false` is required.** The shader moves the vertices, so three.js would otherwise hide the arrow based on its original, unbent position.
- **Transparent canvas.** Where nothing is behind an arrow, it is drawn as a partly transparent tint, so the page background shows through. On a very dark page the arrows will look darker there.
- **Cost.** The scene is rendered twice per frame (once for refraction). With a heavy scan this is the main cost. To reduce it, render pass 1 at half resolution: size `sceneTarget` to half the drawing buffer. `uResolution` stays at the full size.
- **Only what is in `scene` is refracted.** Arrows do not refract each other.
- **Line thickness.** The demo frame uses 1-pixel lines, which is all WebGL supports for basic lines. It is demo content only.
- **Reduced motion.** For users who ask their system for less motion, hold the arrows still:

  ```js
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // if reduceMotion: set uShift to arrow.start + SETTINGS.travel and uOpacity to 1, skip the animation
  ```

---

## 9. Notes for a non-three.js engine

If the product's renderer is not three.js, the technique still transfers. What the engine needs:

1. **A subdivided arrow mesh** with smooth normals on the bevel. This can be exported once from the code above, or modeled in any 3D tool.
2. **A vertex stage that wraps the mesh onto an arc**, with the arc distance as an animated parameter. Alternatively, bake the curve into the mesh and animate a rotation around the arc's center.
3. **A fragment stage** with a tint, a fresnel rim term and one or two specular highlights.
4. **Optional: a copy of the scene color as a texture** for the refraction lookup. This is the only part that needs an extra render pass. If that is not available, use the "tinted glass without refraction" variant in section 7.
5. **Draw order**: arrows after the model, with depth testing against the model disabled.

The values to hand over are the ones in the settings table: color `#009ACE`, tint 0.5, curve 0.3, width 0.65, depth 0.6, roundness 2, loop 1.8 seconds with ease-out motion and a quick fade in, slow fade out.