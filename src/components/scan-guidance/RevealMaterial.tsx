import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { applyStoneTexture } from './stoneTexture';

const STONE_COLOR = new THREE.Color(0xd6d4cf); // light neutral grey with a trace of warmth

const FEEDBACK_BLUE = new THREE.Color('#29b0dc'); // the blue of the scan-guidance video
const now = () => performance.now() / 1000;

/**
 * Ghost → solid reveal driven by the per-vertex `aReveal` attribute.
 *
 * feedbackMode=true (Feedback scan toggle): the same soft, see-through blue as the
 * scan-guidance video. Ragged blue marks sit on the tooth sides until the wand
 * passes over them again, and freshly scanned surface glows blue for a moment
 * (both read the brush's `aPaint` attribute).
 */
export default function RevealMaterial({ feedbackMode = false, revealDriven = false, monochrome = false }: { feedbackMode?: boolean; revealDriven?: boolean; monochrome?: boolean }) {
  const matRef = useRef<THREE.MeshPhysicalMaterial>(null);
  // Shared by every compiled variant, so toggling never needs a recompile
  const uniforms = useRef({ uFeedback: { value: 0 }, uNow: { value: 0 }, uSince: { value: 0 }, uBlue: { value: FEEDBACK_BLUE } }).current;

  useEffect(() => {
    uniforms.uFeedback.value = feedbackMode ? 1 : 0;
    if (feedbackMode) uniforms.uSince.value = now(); // marks start over each time the toggle goes on
  }, [feedbackMode, uniforms]);

  useFrame(() => { uniforms.uNow.value = now(); });

  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;

    const rd = revealDriven;
    const mono = monochrome;

    mat.onBeforeCompile = (shader) => {
      if (mono) applyStoneTexture(shader);
      Object.assign(shader.uniforms, uniforms);
      shader.uniforms.uRevealDriven = { value: rd ? 1.0 : 0.0 };

      shader.vertexShader = `
        attribute float aReveal;
        attribute float aPaint;
        varying float vReveal;
        varying float vPaint;
        varying vec3 vLocalPos;
        varying vec3 vObjNormal;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vReveal = aReveal;
        vPaint = aPaint;
        vLocalPos = transformed;
        vObjNormal = normal;
        `
      );

      shader.fragmentShader = `
        varying float vReveal;
        varying float vPaint;
        varying vec3 vLocalPos;
        varying vec3 vObjNormal;
        uniform float uFeedback;
        uniform float uRevealDriven;
        uniform float uNow;
        uniform float uSince;
        uniform vec3 uBlue;

        float fbHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
        float fbNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(fbHash(i), fbHash(i + vec3(1, 0, 0)), f.x), mix(fbHash(i + vec3(0, 1, 0)), fbHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(fbHash(i + vec3(0, 0, 1)), fbHash(i + vec3(1, 0, 1)), f.x), mix(fbHash(i + vec3(0, 1, 1)), fbHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float reveal = smoothstep(0.02, 0.6, vReveal);
        // Reveal-driven mode (facelift): surface that hasn't been scanned is invisible
        if (uRevealDriven > 0.5 && reveal < 0.5) discard;

        if (uFeedback > 0.5) {
          // Ragged marks on the tooth sides, until the wand comes back to them
          float patches = fbNoise(vLocalPos * 0.16) * 0.7 + fbNoise(vLocalPos * 0.75) * 0.3;
          float mark = smoothstep(0.52, 0.56, patches) * smoothstep(0.2, 0.55, 1.0 - abs(vObjNormal.y)) * step(vPaint, uSince);
          // Just-scanned surface glows, then settles into its real colour
          float fresh = step(uSince, vPaint) * (1.0 - smoothstep(0.0, 0.6, uNow - vPaint));
          outgoingLight = mix(outgoingLight, uBlue, max(mark, fresh) * 0.85);
        }
        #include <opaque_fragment>
        `
      );
    };

    mat.customProgramCacheKey = () => `reveal-material-${rd ? '1' : '0'}-${mono ? 'stone-grey' : 'color'}`;
    mat.needsUpdate = true;
  }, [revealDriven, monochrome, uniforms]);

  // Monochrome (the toolbar tool): matte stone with a strong grain instead of the scanned vertex colours.
  // Keyed so switching rebuilds the material (vertexColors changes the shader).
  return monochrome ? (
    <meshPhysicalMaterial
      key="stone"
      ref={matRef}
      color={STONE_COLOR}
      roughness={0.5}
      metalness={0.0}
      side={THREE.DoubleSide}
      clearcoat={0.12}
      clearcoatRoughness={0.45}
      reflectivity={0.3}
      envMapIntensity={0.9}
      sheen={0.15}
      sheenRoughness={0.7}
      sheenColor={new THREE.Color(0xeeece8)}
      transparent={false}
      depthWrite={true}
    />
  ) : (
    <meshPhysicalMaterial
      key="color"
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
