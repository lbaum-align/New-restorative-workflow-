import type * as THREE from 'three';

/**
 * Neutral grey-ivory "stone model" surface for the Monochrome tool: very fine grain on the albedo and a faint bump (so it
 * doesn't look like plastic), plus a barely-warm tint in the shadows — like a poured plaster model.
 * Works on any MeshPhysicalMaterial — hook it with onBeforeCompile and a customProgramCacheKey.
 */
export function applyStoneTexture(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.vertexShader = 'varying vec3 vStonePos;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\n vStonePos = transformed;',
  );
  shader.fragmentShader = `
    varying vec3 vStonePos;
    float stoneHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float stoneNoise(vec3 x) {
      vec3 i = floor(x), f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(stoneHash(i), stoneHash(i + vec3(1,0,0)), f.x), mix(stoneHash(i + vec3(0,1,0)), stoneHash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(stoneHash(i + vec3(0,0,1)), stoneHash(i + vec3(1,0,1)), f.x), mix(stoneHash(i + vec3(0,1,1)), stoneHash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float stoneHeight(vec3 p) { return stoneNoise(p * 2.5) * 0.5 + stoneNoise(p * 7.0) * 0.32 + stoneNoise(p * 19.0) * 0.18; }
    vec3 stoneBump(vec3 n, vec3 viewPos, float h) {
      vec3 dpdx = dFdx(viewPos), dpdy = dFdy(viewPos);
      float dhx = dFdx(h), dhy = dFdy(h);
      vec3 r1 = cross(dpdy, n), r2 = cross(n, dpdx);
      float det = dot(dpdx, r1);
      vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
      return normalize(abs(det) * n - grad);
    }
  ` + shader.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\n float stoneH = stoneHeight(vStonePos);\n diffuseColor.rgb *= 0.95 + 0.07 * stoneH;')
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      // Barely warm the shadows so they stay grey with a hint of ivory
      float stoneL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      gl_FragColor.rgb *= mix(vec3(1.02, 0.98, 0.93), vec3(1.0), smoothstep(0.12, 0.7, stoneL));`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = stoneBump(normal, -vViewPosition, stoneH * 0.0012);');
}
