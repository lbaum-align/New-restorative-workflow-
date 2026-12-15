import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useJawGeo } from './jawPLYLoader';
import { jawModels } from './jawModelPaths';
import { interArchClearance, occColorIndex, occRgb, OCC_MAX_MM, type OccStep } from './occlusogram';

type HeatmapMode = 'occlusgram' | 'prep-reduction';

interface FullJawHeatmapProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  active: boolean;
  mode: HeatmapMode;
  /** Which arch this mesh is, so the occlusogram can find its vertices in the combined model. */
  arch?: 'upper' | 'lower' | 'both';
  /** Legend step (0.1 or 0.2 mm per color band). */
  step?: OccStep;
}

export default function FullJawHeatmap({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 0.035,
  active,
  mode,
  arch = 'both',
  step = 0.1,
}: FullJawHeatmapProps) {
  const rawGeometry = useJawGeo(url, '');
  // Occlusogram: real clearance to the opposing arch, measured once on the combined model
  const bothGeometry = useJawGeo(jawModels.both_arches, '');
  const lowerGeometry = useJawGeo(jawModels.lower_treatment, '');
  const matRef = useRef<THREE.ShaderMaterial>(null);
  // Stable uniforms: an inline object would be replaced on every re-render, but three.js keeps
  // uploading the first one, so the overlay stayed at opacity 0 whenever the page re-rendered
  // (e.g. every 50 ms during post-processing).
  const uniforms = useMemo(() => ({ uOpacity: { value: 0 } }), []);

  const heatmapGeo = useMemo(() => {
    if (!rawGeometry) return new THREE.BufferGeometry();
    const geo = rawGeometry.clone();
    const pos = geo.attributes.position;
    const normals = geo.attributes.normal;
    const vertexColors = geo.attributes.color;
    const count = pos.count;

    geo.computeBoundingBox();
    const bbox = geo.boundingBox!;
    const sizeX = bbox.max.x - bbox.min.x;
    const sizeY = bbox.max.y - bbox.min.y;
    const sizeZ = bbox.max.z - bbox.min.z;

    const heatColorArr = new Float32Array(count * 3);
    const heatAlphaArr = new Float32Array(count);

    if (mode === 'occlusgram') {
      const lowerCount = lowerGeometry.attributes.position.count;
      const clearance = interArchClearance(bothGeometry, lowerCount);
      const offset = arch === 'upper' ? lowerCount : 0;
      for (let i = 0; i < count; i++) {
        const idx = occColorIndex(clearance[offset + i] ?? Infinity, step);
        if (idx < 0) { heatAlphaArr[i] = 0; continue; }
        const [r, g, b] = occRgb(idx);
        heatColorArr[i * 3] = r;
        heatColorArr[i * 3 + 1] = g;
        heatColorArr[i * 3 + 2] = b;
        heatAlphaArr[i] = 1;
      }
      geo.setAttribute('heatColor', new THREE.BufferAttribute(heatColorArr, 3));
      geo.setAttribute('heatAlpha', new THREE.BufferAttribute(heatAlphaArr, 1));
      return geo;
    }

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      // Skip gum vertices (pink) — only color enamel (white/light)
      if (vertexColors) {
        const r = vertexColors.getX(i);
        const g = vertexColors.getY(i);
        const b = vertexColors.getZ(i);
        const pinkness = r - b;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (pinkness > 0.4 || lum < 0.25) {
          heatAlphaArr[i] = 0;
          continue;
        }
      }

      // Use normals to only color outward-facing surfaces (skip palate floor / inner gum)
      const nz = normals ? normals.getZ(i) : 0;
      if (nz < -0.5) {
        heatAlphaArr[i] = 0;
        continue;
      }

      // Generate a varied heatmap value based on spatial position
      const nx = (x - bbox.min.x) / sizeX;
      const ny = (y - bbox.min.y) / sizeY;
      const nzNorm = (z - bbox.min.z) / sizeZ;

      // Procedural variation using position
      const noise1 = Math.sin(x * 0.4 + y * 0.3) * 0.15;
      const noise2 = Math.cos(y * 0.5 + z * 0.2) * 0.1;
      const noise3 = Math.sin(x * 0.2 - z * 0.4 + 1.5) * 0.08;

      // Spread across full range with hot spots
      let t = ny * 0.4 + nx * 0.25 + nzNorm * 0.15 + noise1 + noise2 + noise3 - 0.05;
      t = Math.max(0, Math.min(1, t));
      // Reduction in mm on the same stepped Figma legend shown under the model (0 → 1.4 mm)
      const rgb = occRgb(occColorIndex(t * OCC_MAX_MM, step));

      heatColorArr[i * 3] = rgb[0];
      heatColorArr[i * 3 + 1] = rgb[1];
      heatColorArr[i * 3 + 2] = rgb[2];
      heatAlphaArr[i] = 1.0;
    }

    geo.setAttribute('heatColor', new THREE.BufferAttribute(heatColorArr, 3));
    geo.setAttribute('heatAlpha', new THREE.BufferAttribute(heatAlphaArr, 1));
    return geo;
  }, [rawGeometry, bothGeometry, lowerGeometry, mode, arch, step]);

  // Full strength as soon as the tool is on (no time-based fade: it depended on frame cadence
  // and could freeze part-way on slow GPUs, leaving the heatmap washed out).
  useFrame(() => {
    if (matRef.current) matRef.current.uniforms.uOpacity.value = active ? 1 : 0;
  });

  return (
    <mesh
      geometry={heatmapGeo}
      position={position}
      rotation={rotation}
      scale={scale}
      renderOrder={10}
      visible={active}
    >
      <shaderMaterial
        ref={matRef}
        vertexShader={`
          attribute vec3 heatColor;
          attribute float heatAlpha;
          varying vec3 vHeatColor;
          varying float vHeatAlpha;
          void main() {
            vHeatColor = heatColor;
            vHeatAlpha = heatAlpha;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          precision mediump float;
          varying vec3 vHeatColor;
          varying float vHeatAlpha;
          uniform float uOpacity;
          void main() {
            if (vHeatAlpha < 0.01) discard;
            gl_FragColor = vec4(vHeatColor, uOpacity);
          }
        `}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={true}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
