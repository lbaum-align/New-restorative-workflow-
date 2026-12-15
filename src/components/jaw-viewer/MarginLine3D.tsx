import { useMemo } from 'react';
import * as THREE from 'three';
import { useJawGeo } from './jawPLYLoader';
import { MARGIN_RINGS, type MarginJaw } from './marginLines';
import { color } from '../../design-system/tokens';

/**
 * Margin line drawn on the jaw mesh: a dark closed outline around the prep
 * with evenly spaced green control points (Figma View page › Margin line).
 * Rings are stored in raw PLY mm; they are shifted by the loaded geometry's
 * original center so they sit on whichever mesh (single jaw or both arches) is passed.
 */
const LINE_COLOR = '#1b1b1b';
const TUBE_RADIUS = 0.14; // mm
const DOT_RADIUS = 0.32;  // mm
const DOT_EVERY = 6;      // one control point every N ring samples

function Ring({ points, offset, selected }: { points: [number, number, number][]; offset: THREE.Vector3; selected: boolean }) {
  const { tube, dots } = useMemo(() => {
    const pts = points.map(p => new THREE.Vector3(p[0], p[1], p[2]).sub(offset));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const tube = new THREE.TubeGeometry(curve, pts.length * 4, TUBE_RADIUS, 6, true);
    const dots = pts.filter((_, i) => i % DOT_EVERY === 0);
    return { tube, dots };
  }, [points, offset]);

  return (
    <group renderOrder={10}>
      <mesh geometry={tube} renderOrder={10}>
        <meshBasicMaterial color={LINE_COLOR} />
      </mesh>
      {dots.map((p, i) => (
        <mesh key={i} position={p} renderOrder={11}>
          <sphereGeometry args={[selected ? DOT_RADIUS * 1.15 : DOT_RADIUS, 12, 12]} />
          <meshBasicMaterial color={color.success} />
        </mesh>
      ))}
    </group>
  );
}

export default function MarginLine3D({
  url,
  jaws,
  teeth,
  selectedTooth,
  rotation,
  scale,
}: {
  /** PLY the rings are drawn on — used for its original center. */
  url: string;
  jaws: MarginJaw[];
  teeth: string[];
  selectedTooth?: string;
  rotation: [number, number, number];
  scale: number;
}) {
  const geo = useJawGeo(url, '');
  const offset = (geo.userData.originalCenter as THREE.Vector3 | undefined) ?? new THREE.Vector3();

  const rings = teeth
    .map(t => ({ tooth: t, ring: MARGIN_RINGS[t] }))
    .filter(r => r.ring && jaws.includes(r.ring.jaw));
  if (rings.length === 0) return null;

  return (
    <group rotation={rotation} scale={scale}>
      {rings.map(r => (
        <Ring key={r.tooth} points={r.ring.points} offset={offset} selected={r.tooth === selectedTooth} />
      ))}
    </group>
  );
}
