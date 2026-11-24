// Drop inside any react-three-fiber <Canvas> so the element picker can select the 3D objects in it (dev only).
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { registerPickScene } from './pickScenes';

export function PickRegistrar({ label, source }: { label: string; source?: string }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    return registerPickScene(gl.domElement, scene, camera, { label, source });
  }, [gl, scene, camera, label, source]);
  return null;
}
