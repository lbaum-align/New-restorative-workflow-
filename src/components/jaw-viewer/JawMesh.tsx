import '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useJawGeo } from './jawPLYLoader';
import { applyStoneTexture } from '../scan-guidance/stoneTexture';

const STONE_COLOR = new THREE.Color(0xd6d4cf); // light neutral grey with a trace of warmth
const STONE_SHEEN = new THREE.Color(0xeeece8);
const GUM_SHEEN   = new THREE.Color(0xffeee6);

interface JawMeshProps {
  url: string;
  textureUrl?: string;
  opacity?: number;
  visible?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  monochrome?: boolean;
}

export default function JawMesh({
  url,
  textureUrl = '',
  opacity = 1,
  visible = true,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 0.055,
  monochrome = false,
}: JawMeshProps) {
  // useJawGeo suspends until PLY + texture baking are complete
  const geometry = useJawGeo(url, textureUrl);

  const isTransparent = opacity < 0.99;

  if (!visible) return null;

  // Use the exact same approach as the scan page
  const materialKey = monochrome ? 'monochrome' : 'colored';

  return (
    <mesh
      key={materialKey}
      geometry={geometry}
      scale={scale}
      position={position}
      rotation={rotation}
      renderOrder={isTransparent ? 1 : 0}
    >
      {monochrome ? (
        <meshPhysicalMaterial
          onBeforeCompile={applyStoneTexture}
          customProgramCacheKey={() => 'jaw-stone-texture-grey'}
          color={STONE_COLOR}
          roughness={0.5}
          metalness={0.0}
          side={THREE.DoubleSide}
          clearcoat={0.12}
          clearcoatRoughness={0.45}
          reflectivity={0.3}
          envMapIntensity={0.9}
          ior={1.4}
          sheen={0.15}
          sheenRoughness={0.7}
          sheenColor={STONE_SHEEN}
          transparent={isTransparent}
          opacity={opacity}
          depthWrite={!isTransparent}
        />
      ) : (
        <meshPhysicalMaterial
          vertexColors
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
          sheenColor={GUM_SHEEN}
          transparent={isTransparent}
          opacity={opacity}
          depthWrite={!isTransparent}
        />
      )}
    </mesh>
  );
}
