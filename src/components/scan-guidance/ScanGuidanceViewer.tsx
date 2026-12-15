import '@react-three/fiber';
import React, {
  useRef, useMemo, useState,
  useCallback, useEffect, useLayoutEffect,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { TrackballControls, Center, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { demoAt, type DemoFrame } from './scanDemo';
import { font, color, radius, space } from '../../design-system/tokens';
import { MODEL_SETS, getModelSet, useModelSet, type JawType, type ModelSetId } from './jawModelSets';
import { loadiTeroPLY } from './iTeroPLYLoader';
import RevealMaterial from './RevealMaterial';
import { useBrushReveal } from './useBrushReveal';
import { useGuidanceEngine } from './useGuidanceEngine';
import GuidanceOverlay from './GuidanceOverlay';
import GuidanceArrows3D from './GuidanceArrows3D';
import type { ScanPhase, GuidanceState, ModelBounds, GuidanceMode } from './types';
import { PickRegistrar } from '../../dev/PickRegistrar';

// ─── Inner scene ──────────────────────────────────────────────────────────────

const BASE_ROT_X = Math.PI * 0.6;
const BASE_ROT_Z = Math.PI;

// Reusable vector for projection (avoids GC)
const _projVec = new THREE.Vector3();

export type { JawType };

export interface CoverageApi {
  take: () => Float32Array | null;
  restore: (data: Float32Array) => void;
  fillAll: () => void;
  reset: () => void;
  generateSegmentSnapshot: (fraction: number) => Float32Array | null;
}

/** A saved scan: which anatomy was captured, and how much of it ('full' = completely scanned). */
export interface SavedScan {
  arch: JawType;
  coverage: Float32Array | 'full';
}
/** Saved scans by position (layer + jaw). The position is only a label: a lower arch can sit under Upper. */
export type CoverageStore = Record<string, SavedScan>;

interface SceneProps {
  onGuidanceUpdate: (g: GuidanceState) => void;
  onReset?: number;
  onFill?: number;
  guidanceMode?: GuidanceMode;
  lockModel?: boolean;
  isScanningRef?: React.RefObject<boolean>;
  /** Smoothed wand-silhouette offset (px from center) so the brush paints under it */
  wandOffsetRef?: React.RefObject<{ x: number; y: number }>;
  showArrows3D?: boolean;
  /** Hide the 3D jaw model mesh (guidance overlay stays visible) */
  hideModel?: boolean;
  jaw?: JawType;
  /** When true, unscanned areas render as vivid blue; disappear as scanned */
  feedbackMode?: boolean;
  /** When true, painting accumulates continuously as the wand moves (no S key needed) */
  continuousScan?: boolean;
  /** Ref populated with snapshot/restore functions for external undo/redo */
  coverageApi?: React.MutableRefObject<CoverageApi | null>;
  /** Called once when the coverage API is first populated (jaw model loaded) */
  onCoverageApiReady?: () => void;
  /** When true, segments with aReveal=0 are discarded (invisible) — used for facelift undo demo */
  revealDriven?: boolean;
  /** Saved coverage per layer + jaw; lets every layer keep its own scan */
  coverageStore?: React.MutableRefObject<CoverageStore>;
  /** Entry of coverageStore currently on screen */
  coverageKey?: string;
  /** Bump to re-read coverageStore (undo/redo) without changing coverageKey */
  coverageVersion?: number;
  /** Called after painted coverage was saved under a key */
  onCoveragePainted?: (key: string) => void;
  /** Monochrome tool: render the jaw as a stone model with a strong surface texture instead of scan colours */
  monochrome?: boolean;
}

const DOF_AXIS: Record<string, 'lr'|'ud'|'fb'|'roll'|'pitch'|'yaw'> = {
  'dof-lr':'lr','bare-lr':'lr','ring-lr':'lr','pulse-lr':'lr','ghost-lr':'lr','wand-lr':'lr','gwand-lr':'lr','bgwand-lr':'lr','fgwand-lr':'lr','fagwand-lr':'lr',
  'dof-ud':'ud','bare-ud':'ud','ring-ud':'ud','pulse-ud':'ud','ghost-ud':'ud','wand-ud':'ud','gwand-ud':'ud','bgwand-ud':'ud','fgwand-ud':'ud','fagwand-ud':'ud',
  'dof-fb':'fb','bare-fb':'fb','ring-fb':'fb','pulse-fb':'fb','ghost-fb':'fb','wand-fb':'fb','gwand-fb':'fb','bgwand-fb':'fb','fgwand-fb':'fb','fagwand-fb':'fb',
  'dof-roll':'roll','bare-roll':'roll','ring-roll':'roll','pulse-roll':'roll','ghost-roll':'roll','wand-roll':'roll','gwand-roll':'roll','bgwand-roll':'roll','fgwand-roll':'roll','fagwand-roll':'roll',
  'dof-pitch':'pitch','bare-pitch':'pitch','ring-pitch':'pitch','pulse-pitch':'pitch','ghost-pitch':'pitch','wand-pitch':'pitch','gwand-pitch':'pitch','bgwand-pitch':'pitch','fgwand-pitch':'pitch','fagwand-pitch':'pitch',
  'dof-yaw':'yaw','bare-yaw':'yaw','ring-yaw':'yaw','pulse-yaw':'yaw','ghost-yaw':'yaw','wand-yaw':'yaw','gwand-yaw':'yaw','bgwand-yaw':'yaw','fgwand-yaw':'yaw','fagwand-yaw':'yaw',
  'fagwand-tilt3d':'yaw','fagwand-spin3d':'roll',
  'rot-cw':'roll','rot-ccw':'roll','rot-tilt':'pitch',
};

// Cache loaded geometries so we never reload the same file — keyed by model set + jaw
const geoCache: Record<string, THREE.BufferGeometry> = {};
const geoLoading: Record<string, Promise<THREE.BufferGeometry>> = {};
const cacheKey = (jaw: JawType, set: ModelSetId) => `${set}:${jaw}`;

/** The jaw's geometry from the chosen model set (Scan page → T+ panel → 3D model). */
export function loadJawGeometry(jaw: JawType, set: ModelSetId = getModelSet()): Promise<THREE.BufferGeometry> {
  const key = cacheKey(jaw, set);
  if (geoCache[key]) return Promise.resolve(geoCache[key]);
  geoLoading[key] ??= Promise.all(MODEL_SETS[set].jaws[jaw].map((p) => loadiTeroPLY(p.ply, 'texture' in p ? p.texture : undefined)))
    .then((parts) => {
      const geo = parts.length === 1 ? parts[0] : mergeGeometries(parts)!;
      if (MODEL_SETS[set].scale !== 1) geo.scale(MODEL_SETS[set].scale, MODEL_SETS[set].scale, MODEL_SETS[set].scale);
      return (geoCache[key] = geo);
    });
  return geoLoading[key];
}

function Scene({ onGuidanceUpdate, onReset, onFill, guidanceMode, lockModel, isScanningRef, wandOffsetRef, showArrows3D = true, hideModel = false, jaw = 'upper', feedbackMode = false, continuousScan = false, coverageApi, onCoverageApiReady, revealDriven = false, monochrome = false, coverageStore, coverageKey, coverageVersion = 0, onCoveragePainted }: SceneProps) {
  // Read straight from the cache so the geometry always belongs to the current jaw,
  // even on the first render after a jaw switch.
  const [, onGeoLoaded] = useState(0);
  const modelSet = useModelSet();
  const modelKey = cacheKey(jaw, modelSet);
  // While another model set loads, keep showing the one we have
  const lastGeoRef = useRef<{ jaw: JawType; geo: THREE.BufferGeometry } | null>(null);
  if (geoCache[modelKey]) lastGeoRef.current = { jaw, geo: geoCache[modelKey] };
  const geometry = geoCache[modelKey] ?? (lastGeoRef.current?.jaw === jaw ? lastGeoRef.current.geo : null);

  useEffect(() => {
    if (geoCache[modelKey]) return;
    let cancelled = false;
    loadJawGeometry(jaw, modelSet).then(() => {
      if (!cancelled) onGeoLoaded(v => v + 1);
    });
    return () => { cancelled = true; };
  }, [jaw, modelSet, modelKey]);

  const meshRef  = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const scanPlaneRef = useRef<THREE.Mesh>(null);
  const { camera, pointer, size } = useThree();
  const raycaster = useRef(new THREE.Raycaster());

  const [phase, setPhase]         = useState<ScanPhase>('idle');
  const [isHovering, setIsHovering] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const currentRegionRef = useRef<string | undefined>(undefined);
  const weakestCenterRef = useRef<{ x: number; z: number } | null>(null);
  const dofTime = useRef(0);
  const frameCount = useRef(0);
  const guidanceRef = useRef<GuidanceState>({
    phase: 'idle', direction: null, hint: '', coveragePercent: 0,
    activeRegion: null, regions: [], stage: 'occlusal', activeEdge: null,
    stageAdvanced: false, targetScreenPos: null, weakestRegion: null,
    modelRotation: { x: 0, y: 0 },
  });

  const { evaluate, resetEngine } = useGuidanceEngine();

  // ── Geometry ──────────────────────────────────────────────────────────────
  const { bounds, enhancedGeo } = useMemo(() => {
    if (!geometry) return { bounds: { minX: -1, maxX: 1, minZ: -1, maxZ: 1, surfaceY: 0 } as ModelBounds, enhancedGeo: new THREE.BufferGeometry() };
    const geo = geometry.clone();
    geo.center();
    geo.computeVertexNormals();

    const pos = geo.attributes.position;
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }

    const hasColors = geo.attributes.color !== undefined;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      let r: number, g: number, b: number;
      if (hasColors) {
        // Raw vertex colors — same look as the scan/view page (JawMesh).
        r = geo.attributes.color.getX(i);
        g = geo.attributes.color.getY(i);
        b = geo.attributes.color.getZ(i);
      } else { r = 0.9; g = 0.85; b = 0.8; }
      col[i * 3]     = Math.min(1, Math.max(0, r));
      col[i * 3 + 1] = Math.min(1, Math.max(0, g));
      col[i * 3 + 2] = Math.min(1, Math.max(0, b));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const surfaceY = (minY + maxY) / 2;
    return { bounds: { minX, maxX, minZ, maxZ, surfaceY } as ModelBounds, enhancedGeo: geo };
  }, [geometry]);

  // 3D surface brush — paints the per-vertex reveal attribute on enhancedGeo.
  const { paintAtLocal, getCoverage, getRegionCoverage, reset, fillAll, getSnapshot, restoreFromSnapshot, generateSegmentSnapshot } = useBrushReveal(enhancedGeo);

  // Expose snapshot/restore/fill/reset/generate to parent for undo/redo coverage
  useEffect(() => {
    if (coverageApi) {
      coverageApi.current = { take: getSnapshot, restore: restoreFromSnapshot, fillAll, reset, generateSegmentSnapshot };
      onCoverageApiReady?.();
    }
    return () => { if (coverageApi) coverageApi.current = null; };
  }, [coverageApi, getSnapshot, restoreFromSnapshot, fillAll, reset, generateSegmentSnapshot]);

  useLayoutEffect(() => {
    if (groupRef.current) groupRef.current.rotation.set(BASE_ROT_X, 0, BASE_ROT_Z);
  }, []);

  // ── Reset on jaw change ────────────────────────────────────────────────────
  const prevJawRef = useRef(geometry);
  useEffect(() => {
    if (prevJawRef.current !== geometry) {
      prevJawRef.current = geometry;
      reset(); resetEngine();
      setPhase('idle'); setStartTime(null); setIsHovering(false);
      currentRegionRef.current = undefined;
      weakestCenterRef.current = null;
      if (groupRef.current) groupRef.current.rotation.set(BASE_ROT_X, 0, BASE_ROT_Z);
    }
  }, [geometry]);

  // ── Reset ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (onReset && onReset > 0) {
      reset(); resetEngine();
      setPhase('idle'); setStartTime(null); setIsHovering(false);
      currentRegionRef.current = undefined;
      weakestCenterRef.current = null;
      if (groupRef.current) groupRef.current.rotation.set(BASE_ROT_X, 0, BASE_ROT_Z);
    }
  }, [onReset]);

  // ── Per-layer coverage ────────────────────────────────────────────────────
  // Shows the saved scan of the active layer + jaw (or an empty canvas). Must stay
  // after the reset effects above, so a restore is never wiped by them.
  const paintDirtyRef = useRef(false);
  const savePainted = useCallback(() => {
    if (!paintDirtyRef.current || !coverageStore || !coverageKey) return;
    paintDirtyRef.current = false;
    const snap = getSnapshot();
    if (!snap) return;
    coverageStore.current[coverageKey] = { arch: jaw, coverage: snap };
    onCoveragePainted?.(coverageKey);
  }, [coverageStore, coverageKey, jaw, getSnapshot, onCoveragePainted]);
  const savePaintedRef = useRef(savePainted);

  useEffect(() => {
    if (!coverageStore || !coverageKey) return;
    // Paint that was still in progress belongs to the previous key
    savePaintedRef.current();
    const saved = coverageStore.current[coverageKey]?.coverage;
    if (saved === 'full') fillAll();
    else if (saved) {
      if (saved.length === enhancedGeo.attributes.position?.count) restoreFromSnapshot(saved);
      else fillAll(); // scanned on the other 3D model set — show it as fully scanned
    }
    else reset();
  }, [coverageStore, coverageKey, coverageVersion, fillAll, restoreFromSnapshot, reset, enhancedGeo]);

  useEffect(() => { savePaintedRef.current = savePainted; }, [savePainted]);

  // ── Fill all (redo) ───────────────────────────────────────────────────────
  useEffect(() => {
    if (onFill && onFill > 0) {
      fillAll();
      setPhase('complete');
    }
  }, [onFill]);

  // ── Frame loop ────────────────────────────────────────────────────────────
  useFrame(() => {
    const mesh = meshRef.current;
    const group = groupRef.current;
    if (!mesh || !group) return;

    // ── Model rotation: mouse follow + bias toward unscanned area ──
    const isSurfaceGuide = guidanceMode === 'surface-guide';
    let targetX = BASE_ROT_X;
    let targetY = 0;

    if (!lockModel) {
      targetX += pointer.y * -0.20;
      targetY += pointer.x * 0.40;

      const wc = weakestCenterRef.current;
      if (wc) {
        if (isSurfaceGuide) {
          targetX += (wc.z - 0.5) * -0.55;
          targetY += (wc.x - 0.5) * 0.80;
        } else {
          targetX += (wc.z - 0.5) * -0.15;
          targetY += (wc.x - 0.5) * 0.25;
        }
      }
    }

    const lerpSpeed = lockModel ? 0.10 : (isSurfaceGuide ? 0.04 : 0.14);
    group.rotation.x += (targetX - group.rotation.x) * lerpSpeed;
    group.rotation.y += (targetY - group.rotation.y) * lerpSpeed;
    group.rotation.z  = BASE_ROT_Z;

    // ── 6DoF model animation (disabled when locked) ──
    const axis = (!lockModel && guidanceMode) ? DOF_AXIS[guidanceMode] : undefined;
    dofTime.current += 0.018;
    const sin = Math.sin(dofTime.current * 1.6);
    const m = meshRef.current;
    if (m) {
      if (axis === 'lr')         { group.position.x = sin * 0.12; group.position.y *= 0.92; m.scale.setScalar(0.055); }
      else if (axis === 'ud')    { group.position.y = sin * 0.10; group.position.x *= 0.92; m.scale.setScalar(0.055); }
      else if (axis === 'fb')    { group.position.x *= 0.92; group.position.y *= 0.92; m.scale.setScalar(0.055 * (1 + sin * 0.12)); }
      else if (axis === 'roll')  { group.position.x *= 0.92; group.position.y *= 0.92; group.rotation.z = BASE_ROT_Z + sin * 0.12; m.scale.setScalar(0.055); }
      else if (axis === 'pitch') { group.position.x *= 0.92; group.position.y *= 0.92; group.rotation.x = targetX + sin * 0.15; m.scale.setScalar(0.055); }
      else if (axis === 'yaw')   { group.position.x *= 0.92; group.position.y *= 0.92; group.rotation.y = targetY + sin * 0.18; m.scale.setScalar(0.055); }
      else { group.position.x += (0 - group.position.x) * 0.08; group.position.y += (0 - group.position.y) * 0.08; m.scale.setScalar(0.055); }
    }

    // Raycast against the invisible scan plane for reliable hit detection
    raycaster.current.setFromCamera(pointer, camera);
    const scanPlane = scanPlaneRef.current;
    const planeHits = scanPlane ? raycaster.current.intersectObject(scanPlane, false) : [];
    const hitting = planeHits.length > 0;

    if (hitting !== isHovering) setIsHovering(hitting);

    const coverage = getCoverage();
    let currentPhase: ScanPhase = phase;

    const isSKeyDown = continuousScan || (isScanningRef ? isScanningRef.current : false);
    frameCount.current++;

    if (coverage >= 0.95) {
      currentPhase = 'complete';
    } else if (isSKeyDown) {
      if (startTime === null) setStartTime(Date.now());
      currentPhase = 'scanning';

      {
        const rangeX = bounds.maxX - bounds.minX;
        const rangeZ = bounds.maxZ - bounds.minZ;

        // === 3D surface brush ===
        // Raycast the ACTUAL mesh under the wand silhouette's scanner tip and
        // reveal the vertices within a 3D radius of the hit. Works from any
        // camera angle (occlusal / buccal / lingual) and paints tooth walls,
        // not just a top-down shadow. The silhouette follows the mouse
        // (container-center + wandOffset, see WandFrame in GuidanceOverlay).
        const W = size.width, H = size.height;
        const off = wandOffsetRef?.current ?? { x: 0, y: 0 };
        const ndcX = ((W / 2 + off.x) / W) * 2 - 1;
        const ndcY = -(((H / 2 + off.y) / H) * 2 - 1);

        raycaster.current.setFromCamera({ x: ndcX, y: ndcY } as THREE.Vector2, camera);
        const hits = raycaster.current.intersectObject(mesh, false);
        if (hits.length > 0) {
          const localPt = mesh.worldToLocal(hits[0].point.clone());
          const radius = Math.max(rangeX, rangeZ) * 0.12;
          paintAtLocal(localPt, radius);
          paintDirtyRef.current = true;

          // Determine active region from the hit point
          const rnx = (localPt.x - bounds.minX) / rangeX;
          const rnz = (localPt.z - bounds.minZ) / rangeZ;
          if      (rnx < 0.5 && rnz < 0.5) currentRegionRef.current = 'upper-left';
          else if (rnx >= 0.5 && rnz < 0.5) currentRegionRef.current = 'upper-right';
          else if (rnx < 0.5)              currentRegionRef.current = 'lower-left';
          else                            currentRegionRef.current = 'lower-right';
        }
      }
    } else if (startTime !== null && !isSKeyDown) {
      currentPhase = 'paused';
    }

    if (!isSKeyDown || coverage >= 0.95) savePainted();

    if (currentPhase !== phase) setPhase(currentPhase);

    // ── Evaluate guidance ──
    const guidance = evaluate(currentPhase, coverage, getRegionCoverage, currentRegionRef.current);

    // ── Project weakest region center from 3D → screen space ──
    const wr = guidance.weakestRegion;
    if (wr && guidance.direction) {
      // Compute center of weakest region in model-local space
      const wrCenterX = bounds.minX + ((wr.xMin + wr.xMax) / 2) * (bounds.maxX - bounds.minX);
      const wrCenterZ = bounds.minZ + ((wr.zMin + wr.zMax) / 2) * (bounds.maxZ - bounds.minZ);

      // Use the model's surface Y for accurate projection onto the visible surface
      _projVec.set(wrCenterX, bounds.surfaceY, wrCenterZ);
      mesh.localToWorld(_projVec);
      _projVec.project(camera);

      guidance.targetScreenPos = {
        x: Math.min(0.95, Math.max(0.05, (_projVec.x + 1) / 2)),
        y: Math.min(0.95, Math.max(0.05, (1 - _projVec.y) / 2)),
      };

      // Store for rotation bias (normalized 0-1)
      weakestCenterRef.current = {
        x: (wr.xMin + wr.xMax) / 2,
        z: (wr.zMin + wr.zMax) / 2,
      };
    } else {
      guidance.targetScreenPos = null;
      weakestCenterRef.current = null;
    }

    // Pass actual model rotation delta to the overlay
    guidance.modelRotation = {
      x: group.rotation.x - BASE_ROT_X,
      y: group.rotation.y,
    };

    const finalGuidance = { ...guidance, coveragePercent: coverage };
    guidanceRef.current = finalGuidance;
    onGuidanceUpdate(finalGuidance);
  });

  return (
    <>
      <ambientLight intensity={0.15} />
      <directionalLight position={[5, 8, 5]}   intensity={0.8}  castShadow color="#f5f0e8" />
      <directionalLight position={[-5, 5, -5]}  intensity={0.35} color="#e8eef5" />
      <directionalLight position={[0, -3, 5]}   intensity={0.25} />
      <directionalLight position={[0, 5, -5]}   intensity={0.2}  />
      <pointLight       position={[0, 10, 0]}   intensity={0.2}  color="#fff5e6" />
      <pointLight       position={[3, 0, 3]}    intensity={0.15} color="#e6f0ff" />
      <Environment preset="apartment" background={false} />

      <Center>
        {/* Upper arch is exported crowns-up; roll it 180° about the view axis
            so crowns point down (anatomically correct) while keeping the same
            face toward the camera. */}
        <group rotation={[0, 0, jaw === 'upper' || jaw === 'lower' ? Math.PI : 0]}>
          <group ref={groupRef}>
            <mesh ref={meshRef} geometry={enhancedGeo} scale={0.055} visible={!hideModel}>
              <RevealMaterial feedbackMode={feedbackMode} revealDriven={revealDriven} monochrome={monochrome} />
            </mesh>
            {/* Invisible scan box — catches raycasts reliably from any angle */}
            <mesh ref={scanPlaneRef} scale={0.055} renderOrder={-1}>
              <boxGeometry args={[
                (bounds.maxX - bounds.minX) * 2.5,
                (bounds.maxZ - bounds.minZ) * 2.5,
                (bounds.maxZ - bounds.minZ) * 2.5,
              ]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      </Center>

      {/* ScanningBoundary removed — scanning happens from the guidance element itself */}

      <TrackballControls
        rotateSpeed={3.0}
        zoomSpeed={1.2}
        panSpeed={0.5}
        staticMoving={false}
        dynamicDampingFactor={0.12}
        minDistance={0.5}
        maxDistance={10}
        makeDefault
      />
    </>
  );
}


// ─── Exported Viewer ─────────────────────────────────────────────────────────

interface ScanGuidanceViewerProps {
  resetTrigger: number;
  fillTrigger?: number;
  guidanceMode?: GuidanceMode;
  lockModel?: boolean;
  hideTopBar?: boolean;
  showArrows?: boolean;
  ghostMain?: boolean;
  syncMain?: boolean;
  /** Hide the main (white) wand silhouette — arrows still show */
  hideMain?: boolean;
  /** Hide the 3D jaw model mesh — guidance overlay stays visible */
  hideModel?: boolean;
  /** When true, scanning only occurs while right mouse button is held */
  requireRightClick?: boolean;
  /** Which jaw model to render */
  jaw?: JawType;
  /** Freeze the ghost wand animation (idle scan-assist state — shows static white silhouette) */
  pauseAnimation?: boolean;
  /** Live Feedback mode: show blue marks on unscanned areas; clear as scanning happens */
  /** The Feedback scan toggle — blue marks on the model */
  scanFeedback?: boolean;
  feedbackMode?: boolean;
  /** Painting accumulates continuously as wand moves (no S key needed) */
  continuousScan?: boolean;
  /** Ref populated with take/restore functions for undo/redo coverage snapshots */
  coverageApi?: React.MutableRefObject<CoverageApi | null>;
  /** Called once when the coverage API is first populated (jaw model loaded and ready) */
  onCoverageApiReady?: () => void;
  /** When true, segments with aReveal=0 are discarded — used for facelift undo demo */
  revealDriven?: boolean;
  /** Saved coverage per layer + jaw; lets every layer keep its own scan */
  coverageStore?: React.MutableRefObject<CoverageStore>;
  /** Entry of coverageStore currently on screen */
  coverageKey?: string;
  /** Bump to re-read coverageStore (undo/redo) without changing coverageKey */
  coverageVersion?: number;
  /** Called after painted coverage was saved under a key */
  onCoveragePainted?: (key: string) => void;
  /** Monochrome tool: render the jaw as a stone model with a strong surface texture instead of scan colours */
  monochrome?: boolean;
  /** Scan-guidance demo: a new non-zero id plays it from the start, 0 stops it (see scanDemo.ts) */
  demoId?: number;
  /** The demo played to its end */
  onDemoEnd?: () => void;
}

export default function ScanGuidanceViewer({ resetTrigger, fillTrigger = 0, guidanceMode = 'classic', lockModel = false, hideTopBar = false, scanFeedback = false, showArrows = true, ghostMain = false, syncMain = false, hideMain = false, hideModel = false, requireRightClick = false, jaw = 'upper', pauseAnimation = false, feedbackMode = false, continuousScan = false, coverageApi, onCoverageApiReady, revealDriven = false, monochrome = false, coverageStore, coverageKey, coverageVersion, onCoveragePainted, demoId = 0, onDemoEnd }: ScanGuidanceViewerProps) {
  const [guidance, setGuidance] = useState<GuidanceState>({
    phase: 'idle', direction: null, hint: '', coveragePercent: 0,
    activeRegion: null, regions: [],
    stage: 'occlusal', activeEdge: null, stageAdvanced: false,
    targetScreenPos: null, weakestRegion: null, modelRotation: { x: 0, y: 0 },
  });
  const [elapsed, setElapsed]     = useState(0);
  const [pointerNDC, setPointerNDC] = useState({ x: 0, y: 0 });
  const [flashActive, setFlashActive] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  // Pre-smoothed wand offset (pixels) fed from RAF lerp loop
  const [wandOffset, setWandOffset] = useState({ x: 0, y: 0 });

  const containerRef    = useRef<HTMLDivElement>(null);
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Raw pointer stored in a ref so the RAF loop always sees the latest value
  const rawPointerRef   = useRef({ x: 0, y: 0 });
  // Smoothed offset stored in a ref to avoid stale closure in the loop
  const smoothedRef     = useRef({ x: 0, y: 0 });
  const containerSizeRef = useRef(containerSize);
  const lockModelRef     = useRef(lockModel);
  // S key gates scanning — hold S to scan
  const isScanningRef   = useRef(false);

  // ── Demo: drives the wand and the S key from a script, like the scan-guidance video ──
  const [demo, setDemo] = useState<DemoFrame | null>(null);
  const demoActiveRef = useRef(false);
  const onDemoEndRef = useRef(onDemoEnd);
  onDemoEndRef.current = onDemoEnd;
  useEffect(() => {
    if (!demoId) return;
    const ds = document.documentElement.dataset;
    const savedMotion = ds.wandMotion;
    demoActiveRef.current = true;
    const start = performance.now();
    let raf = 0;
    let last = '';
    const tick = (now: number) => {
      const f = demoAt((now - start) / 1000);
      if (!f) { finish(); onDemoEndRef.current?.(); return; }
      // Wand offset (px) → the pointer value the follow loop turns back into that offset
      const cw = containerSizeRef.current.width || 1440, ch = containerSizeRef.current.height || 673;
      const k = Math.min(cw / 1440, ch / 673);
      const scale = lockModelRef.current ? 0.45 : 0.35;
      rawPointerRef.current = { x: (f.x * k) / (cw * scale), y: -(f.y * k) / (ch * scale * 0.72) };
      isScanningRef.current = f.scanning;
      // The wand's move comes from the Wand panel's motion setting — borrowed for each hint
      if (f.hint) ds.wandMotion = f.hint; else if (savedMotion) ds.wandMotion = savedMotion; else delete ds.wandMotion;
      const key = `${f.hint}|${f.caption?.title}|${f.scanning}`;
      if (key !== last) { last = key; setDemo(f); }
      raf = requestAnimationFrame(tick);
    };
    const finish = () => {
      cancelAnimationFrame(raf);
      demoActiveRef.current = false;
      isScanningRef.current = false;
      if (savedMotion) ds.wandMotion = savedMotion; else delete ds.wandMotion;
      setDemo(null);
    };
    raf = requestAnimationFrame(tick);
    return finish;
  }, [demoId]);

  // Keep refs in sync with props/state
  useEffect(() => { containerSizeRef.current = containerSize; }, [containerSize]);
  useEffect(() => { lockModelRef.current = lockModel; }, [lockModel]);

  const handleGuidance = useCallback((g: GuidanceState) => {
    setGuidance(g);
    if (g.stageAdvanced) {
      setFlashActive(true);
      if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = setTimeout(() => setFlashActive(false), 600);
    }
  }, []);

  const pointerThrottle = useRef(0);
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || demoActiveRef.current) return;
    const x =  (e.clientX - rect.left) / rect.width  * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    // Always update the ref (read by RAF loop — no re-render)
    rawPointerRef.current = { x, y };
    // Only update React state every ~50ms to avoid excess re-renders
    const now = performance.now();
    if (now - pointerThrottle.current > 50) {
      pointerThrottle.current = now;
      setPointerNDC({ x, y });
    }
  }, []);

  const handleMouseDown = useCallback((_e: React.MouseEvent<HTMLDivElement>) => {
    // scanning now gated by S key, not mouse button
  }, []);

  const handleContextMenu = useCallback((_e: React.MouseEvent<HTMLDivElement>) => {
    // no-op — scanning via S key
  }, []);

  // S key held = scanning active; A/D keys = directional control of main wand
  const [keyDir, setKeyDir] = useState<-1 | 0 | 1>(0);
  useEffect(() => {
    const held = new Set<string>();
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 's') isScanningRef.current = true;
      if (k === 'a' && !held.has('a')) { held.add('a'); setKeyDir(-1); }
      if (k === 'd' && !held.has('d')) { held.add('d'); setKeyDir(1); }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 's') isScanningRef.current = false;
      if (k === 'a') { held.delete('a'); setKeyDir(held.has('d') ? 1 : 0); }
      if (k === 'd') { held.delete('d'); setKeyDir(held.has('a') ? -1 : 0); }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, []);

  // RAF lerp loop — runs every frame, smoothly interpolates the wand offset
  useEffect(() => {
    let rafId: number;
    const loop = () => {
      const raw   = rawPointerRef.current;
      const curr  = smoothedRef.current;
      const cw    = containerSizeRef.current.width  || 1200;
      const ch    = containerSizeRef.current.height || 800;
      const locked = lockModelRef.current;
      // Scale: how far the silhouette moves — bigger = follows mouse further
      const scale = locked ? 0.45 : 0.35;
      const targetX =  raw.x * cw * scale;
      const targetY = -raw.y * ch * scale * 0.72;
      // Lerp factor — higher = snappier tracking, less lag
      const t = locked ? 0.55 : 0.50;
      const nx = curr.x + (targetX - curr.x) * t;
      const ny = curr.y + (targetY - curr.y) * t;
      // Very low threshold so small movements aren't swallowed
      if (Math.abs(nx - curr.x) > 0.001 || Math.abs(ny - curr.y) > 0.001) {
        smoothedRef.current = { x: nx, y: ny };
        setWandOffset({ x: nx, y: ny });
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []); // runs once; reads live values from refs

  // Track container size for arrow pixel calculations
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setContainerSize({ width: r.width, height: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Elapsed timer
  const startTimeRef = useRef<number | null>(null);
  useEffect(() => {
    if (guidance.phase === 'scanning' && !startTimeRef.current) startTimeRef.current = Date.now();
    if (guidance.phase === 'idle') { startTimeRef.current = null; setElapsed(0); }
  }, [guidance.phase]);

  useEffect(() => {
    if (!startTimeRef.current || guidance.phase === 'complete') return;
    const id = setInterval(() => {
      if (startTimeRef.current) setElapsed((Date.now() - startTimeRef.current) / 1000);
    }, 200);
    return () => clearInterval(id);
  }, [guidance.phase]);

  useEffect(() => {
    startTimeRef.current = null;
    setElapsed(0); setFlashActive(false);
    if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
  }, [resetTrigger]);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      style={{ position: 'relative', width: '100%', height: '100%' }}
    >
      <Canvas
        camera={{ position: [0, -1.5, 3.5], fov: 40, near: 0.01, far: 1000, up: [0, 1, 0] }}
        gl={{
          antialias: true, alpha: true, preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.7,
        }}
        style={{ touchAction: 'none' }}
        dpr={[1, 2]}
      >
        <PickRegistrar label="Scan viewer" source="src/components/scan-guidance/ScanGuidanceViewer.tsx" />
        <Scene
          onGuidanceUpdate={handleGuidance}
          onReset={resetTrigger}
          onFill={fillTrigger}
          guidanceMode={guidanceMode}
          lockModel={lockModel}
          isScanningRef={isScanningRef}
          wandOffsetRef={smoothedRef}
          showArrows3D={showArrows}
          hideModel={hideModel}
          jaw={jaw}
          feedbackMode={scanFeedback}
          continuousScan={continuousScan}
          coverageApi={coverageApi}
          onCoverageApiReady={onCoverageApiReady}
          revealDriven={revealDriven}
          monochrome={monochrome}
          coverageStore={coverageStore}
          coverageKey={coverageKey}
          coverageVersion={coverageVersion}
          onCoveragePainted={onCoveragePainted}
        />
      </Canvas>

      <GuidanceOverlay
        guidance={guidance}
        elapsedSeconds={elapsed}
        pointerNDC={pointerNDC}
        flashActive={flashActive}
        containerSize={containerSize}
        mode={demo ? (demo.hint === 'rock' ? 'fagwand-rock3d' : 'fagwand-tilt3d') : guidanceMode}
        wandOffset={wandOffset}
        hideTopBar={hideTopBar}
        showArrows={demo ? !!demo.hint : showArrows}
        ghostMain={ghostMain}
        syncMain={syncMain}
        hideMain={hideMain}
        keyDir={keyDir}
        pauseAnimation={demo ? !demo.hint : pauseAnimation}
        feedbackMode={feedbackMode}
      />

      {demo?.caption && (
        <div
          key={demo.caption.title}
          style={{
            position: 'absolute', left: '50%', top: '58%', transform: 'translate(-50%, -50%)', pointerEvents: 'none',
            textAlign: 'center', fontFamily: font.family, color: color.neutral800,
            background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(6px)', borderRadius: radius.xl,
            padding: `${space[3]} ${space[6]}`, animation: 'scan-demo-caption 0.35s ease-out',
          }}
        >
          <style>{'@keyframes scan-demo-caption { from { opacity: 0; transform: translate(-50%, -40%); } }'}</style>
          <div style={{ fontSize: font.size['3xl'], fontWeight: font.weight.medium }}>{demo.caption.title}</div>
          {demo.caption.text && <div style={{ fontSize: font.size.lg, color: color.neutral600, marginTop: space[1] }}>{demo.caption.text}</div>}
        </div>
      )}
    </div>
  );
}
