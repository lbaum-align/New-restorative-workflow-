import { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * Ghost → solid reveal driven by the per-vertex `aReveal` attribute.
 *
 * feedbackMode=false (default): unscanned areas are a subtle ghost tint.
 * feedbackMode=true: unscanned areas render as vivid #009ACE blue — disappear
 * as they are painted by the scan brush (Live Feedback toolbar mode).
 *
 * customProgramCacheKey differentiates the two variants so Three.js compiles
 * each once and caches both — subsequent toggles are instant.
 */
export default function RevealMaterial({ feedbackMode = false, revealDriven = false }: { feedbackMode?: boolean; revealDriven?: boolean }) {
  const matRef = useRef<THREE.MeshPhysicalMaterial>(null);

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;

    const fb = feedbackMode;
    const rd = revealDriven;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFeedback = { value: fb ? 1.0 : 0.0 };
      shader.uniforms.uRevealDriven = { value: rd ? 1.0 : 0.0 };

      shader.vertexShader = `
        attribute float aReveal;
        varying float vReveal;
        varying vec3 vLocalPos;
        varying vec3 vObjNormal;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vReveal = aReveal;
        vLocalPos = transformed;
        vObjNormal = normal;
        `
      );

      shader.fragmentShader = `
        varying float vReveal;
        varying vec3 vLocalPos;
        varying vec3 vObjNormal;
        uniform float uFeedback;
        uniform float uRevealDriven;
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>

        float reveal = smoothstep(0.02, 0.6, vReveal);

        if (uFeedback > 0.5) {
          // Bilinear value noise — fully inlined, no function declarations needed.
          // Uses XZ plane at two scales for organic multi-size patches.
          // Octave 1 — XZ plane, large blobs
          vec2 gp1 = vLocalPos.xz * 0.10 + vec2(3.7, 1.3);
          vec2 ip1 = floor(gp1);
          vec2 fp1 = fract(gp1);
          fp1 = fp1 * fp1 * (3.0 - 2.0 * fp1);
          float n00 = fract(sin(dot(ip1,              vec2(127.1, 311.7))) * 43758.5);
          float n10 = fract(sin(dot(ip1 + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5);
          float n01 = fract(sin(dot(ip1 + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5);
          float n11 = fract(sin(dot(ip1 + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5);
          float noise1 = mix(mix(n00, n10, fp1.x), mix(n01, n11, fp1.x), fp1.y);

          // Octave 2 — XY plane, breaks up horizontal clustering
          vec2 gp2 = vLocalPos.xy * 0.14 + vec2(11.5, 6.2);
          vec2 ip2 = floor(gp2);
          vec2 fp2 = fract(gp2);
          fp2 = fp2 * fp2 * (3.0 - 2.0 * fp2);
          float m00 = fract(sin(dot(ip2,              vec2(269.5, 183.3))) * 43758.5);
          float m10 = fract(sin(dot(ip2 + vec2(1.0, 0.0), vec2(269.5, 183.3))) * 43758.5);
          float m01 = fract(sin(dot(ip2 + vec2(0.0, 1.0), vec2(269.5, 183.3))) * 43758.5);
          float m11 = fract(sin(dot(ip2 + vec2(1.0, 1.0), vec2(269.5, 183.3))) * 43758.5);
          float noise2 = mix(mix(m00, m10, fp2.x), mix(m01, m11, fp2.x), fp2.y);

          // Octave 3 — YZ plane, adds vertical variation
          vec2 gp3 = vLocalPos.yz * 0.18 + vec2(7.9, 14.1);
          vec2 ip3 = floor(gp3);
          vec2 fp3 = fract(gp3);
          fp3 = fp3 * fp3 * (3.0 - 2.0 * fp3);
          float p00 = fract(sin(dot(ip3,              vec2(419.2, 371.9))) * 43758.5);
          float p10 = fract(sin(dot(ip3 + vec2(1.0, 0.0), vec2(419.2, 371.9))) * 43758.5);
          float p01 = fract(sin(dot(ip3 + vec2(0.0, 1.0), vec2(419.2, 371.9))) * 43758.5);
          float p11 = fract(sin(dot(ip3 + vec2(1.0, 1.0), vec2(419.2, 371.9))) * 43758.5);
          float noise3 = mix(mix(p00, p10, fp3.x), mix(p01, p11, fp3.x), fp3.y);

          float noise = noise1 * 0.45 + noise2 * 0.35 + noise3 * 0.20;

          // Rough shape edges via high-freq noise threshold shift
          vec2 gp4 = vLocalPos.xz * 0.8 + vLocalPos.yz * 0.6 + vec2(22.1, 8.7);
          vec2 ip4 = floor(gp4);
          vec2 fp4 = fract(gp4);
          fp4 = fp4 * fp4 * (3.0 - 2.0 * fp4);
          float r00 = fract(sin(dot(ip4,              vec2(127.1, 311.7))) * 43758.5);
          float r10 = fract(sin(dot(ip4 + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5);
          float r01 = fract(sin(dot(ip4 + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5);
          float r11 = fract(sin(dot(ip4 + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5);
          float roughNoise = mix(mix(r00, r10, fp4.x), mix(r01, r11, fp4.x), fp4.y);
          float edgeShift = (roughNoise - 0.5) * 0.28;
          float noisePatch = step(0.55 + edgeShift, noise);

          // Object-space normal Y: vertical surfaces (tooth sides, gumline edges) have low abs(vObjNormal.y).
          // Start the band higher (0.5) so only truly edge-facing surfaces qualify.
          float sideFacing = 1.0 - abs(vObjNormal.y);
          float edgeBand = smoothstep(0.5, 0.88, sideFacing);

          float blueMask = step(0.35, edgeBand * noisePatch * (1.0 - reveal));

          vec3 feedbackBlue = vec3(0.224, 0.157, 0.741);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, feedbackBlue, blueMask);
          gl_FragColor.a = 1.0;
        } else if (uRevealDriven > 0.5) {
          // Reveal-driven mode (facelift undo): segments with aReveal=0 are invisible
          if (reveal < 0.5) discard;
          gl_FragColor.a = 1.0;
        } else {
          // Default mode — fully opaque, aReveal has no effect on visibility
          gl_FragColor.a = 1.0;
        }
        `
      );
    };

    // Different cache keys → Three.js compiles each variant once, then reuses
    mat.customProgramCacheKey = () => `reveal-material-${fb ? '1' : '0'}-${rd ? '1' : '0'}`;
    mat.needsUpdate = true;
  }, [feedbackMode, revealDriven]);

  return (
    <meshPhysicalMaterial
      ref={matRef}
      vertexColors={true}
      roughness={0.2}
      metalness={0.0}
      side={THREE.DoubleSide}
      clearcoat={0.5}
      clearcoatRoughness={0.12}
      reflectivity={0.45}
      envMapIntensity={1.0}
      ior={1.52}
      sheen={0.28}
      sheenRoughness={0.65}
      sheenColor={new THREE.Color(0xffeee6)}
      transparent={false}
      depthWrite={true}
    />
  );
}
