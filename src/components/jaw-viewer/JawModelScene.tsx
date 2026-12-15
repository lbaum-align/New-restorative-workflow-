import '@react-three/fiber';
import { Suspense, useState } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import JawMesh from './JawMesh';
import JawControls from './JawControls';
import OcclusogramHeatmapOverlay from './OcclusogramHeatmapOverlay';
import ToothHeatmapOverlay from './ToothHeatmapOverlay';
import FullJawHeatmap from './FullJawHeatmap';
import MarginLine3D from './MarginLine3D';
import type { OccStep } from './occlusogram';
import ToothMarkers from './ToothMarkers';
import { jawModels } from './jawModelPaths';
import hdrUrl from '@/assets/lebombo_1k.hdr?url';

interface LayerState {
  upper: number;
  lower: number;
  upperVisible: boolean;
  lowerVisible: boolean;
}

interface JawModelSceneProps {
  selectedView: number;
  layerStates: {
    pretreatment?: LayerState;
    treatment?: LayerState;
    additional?: LayerState;
  };
  isToolActive: boolean;
  isPrepQCActive: boolean;
  isTrimActive: boolean;
  trimSelectedLayer: 'pre-treatment' | 'treatment';
  monochrome?: boolean;
  isOcclusogramActive?: boolean;
  occlusogramSelectedLayer?: 'pre-treatment' | 'treatment' | 'additional';
  isPrepReductionActive?: boolean;
  /** Occlusogram legend step: 0.1 or 0.2 mm per color band. */
  occlusogramStep?: OccStep;
  bothUpperPos?: [number, number, number];
  bothLowerPos?: [number, number, number];
  singleUpperPos?: [number, number, number];
  /** Teeth whose margin line is drawn on the model (FDI numbers). */
  marginTeeth?: string[];
  marginSelectedTooth?: string;
  showToothMarkers?: boolean;
}

const SCALE = 0.035;

// Upper arch flipped 180° (crowns down) to match the scan-guidance orientation.
// Equivalent to rolling the old [0.6π, 0, π] 180° about the view axis.
const UPPER_ROT: [number, number, number] = [-Math.PI * 0.6, 0, 0];
// Combined both-arches model keeps its original orientation.
const BOTH_ROT: [number, number, number] = [Math.PI * 0.6, Math.PI, Math.PI];
// Lower arch: the original orientation rolled 180° about the view axis (upside down), same as the upper arch above.
const LOWER_ROT: [number, number, number] = (() => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...BOTH_ROT, 'XYZ'));
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI));
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return [e.x, e.y, e.z];
})();

export const DEFAULT_BOTH_UPPER_POS: [number, number, number] = [-0.35, -0.10, 0.75];
export const DEFAULT_BOTH_LOWER_POS: [number, number, number] = [0.25, 0.00, -0.40];
const SINGLE_POS: [number, number, number] = [0, 0, 0];

export default function JawModelScene({
  selectedView,
  layerStates,
  isToolActive,
  isPrepQCActive,
  isTrimActive,
  trimSelectedLayer,
  monochrome = false,
  isOcclusogramActive = false,
  occlusogramSelectedLayer = 'treatment',
  isPrepReductionActive = false,
  occlusogramStep = 0.1,
  singleUpperPos = SINGLE_POS,
  showToothMarkers = false,
  marginTeeth = [],
  marginSelectedTooth,
}: JawModelSceneProps) {
  const isBoth    = selectedView === 2;
  const showUpper = selectedView === 0;
  const showLower = selectedView === 1;

  function getLayerProps(layer: 'pretreatment' | 'treatment', jaw: 'upper' | 'lower') {
    const state = layerStates[layer];
    if (!state) return { opacity: 0, visible: false };
    const isVisible = jaw === 'upper' ? state.upperVisible : state.lowerVisible;
    const sliderOpacity = (jaw === 'upper' ? state.upper : state.lower) / 100;
    if (!isVisible) return { opacity: 0, visible: false };
    if (isOcclusogramActive) {
      const occLayer = occlusogramSelectedLayer === 'pre-treatment' ? 'pretreatment' : 'treatment';
      return layer === occLayer
        ? { opacity: 1, visible: true }
        : { opacity: 0, visible: false };
    }
    if (isToolActive && !isPrepQCActive && !isTrimActive) {
      return layer === 'treatment'
        ? { opacity: 1, visible: true }
        : { opacity: 0, visible: false };
    }
    if (isTrimActive) {
      const trimLayer = trimSelectedLayer === 'pre-treatment' ? 'pretreatment' : 'treatment';
      return layer === trimLayer
        ? { opacity: 1, visible: true }
        : { opacity: 0, visible: false };
    }
    return { opacity: sliderOpacity, visible: sliderOpacity > 0 };
  }

  const uPre = getLayerProps('pretreatment', 'upper');
  const uTrt = getLayerProps('treatment', 'upper');
  const lPre = getLayerProps('pretreatment', 'lower');
  const lTrt = getLayerProps('treatment', 'lower');

  // Combine view visibility with layer visibility — keeps all components mounted for instant switching
  const uTrtVisible = showUpper && uTrt.visible;
  const uPreVisible = showUpper && uPre.visible;
  const lTrtVisible = showLower && lTrt.visible;
  const lPreVisible = showLower && lPre.visible;

  const upperPos = singleUpperPos;

  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null);

  const getHeatmapMode = () => {
    if (isOcclusogramActive) return 'occlusgram';
    if (isPrepReductionActive) return 'prep-reduction';
    return 'none';
  };

  const heatmapMode = getHeatmapMode();

  // Which PLY to use for occlusogram heatmap overlay based on selected layer
  const occUpperUrl = occlusogramSelectedLayer === 'pre-treatment'
    ? jawModels.upper_pretreatment
    : jawModels.upper_treatment;
  const occLowerUrl = occlusogramSelectedLayer === 'pre-treatment'
    ? jawModels.lower_pretreatment
    : jawModels.lower_treatment;

  return (
    <>
      <ambientLight intensity={0.22} color="#f8f5f2" />
      <directionalLight position={[4, 7, 5]} intensity={1.05} castShadow color="#fff8f2" />
      <directionalLight position={[-5, 3, 2]} intensity={0.45} color="#eaf0ff" />
      <directionalLight position={[0, -4, 4]} intensity={0.22} color="#fff0e8" />
      <directionalLight position={[0, 2, -5]} intensity={0.18} color="#f0f4ff" />
      <pointLight position={[0, 8, 0]} intensity={0.15} color="#ffffff" />
      <Environment files={hdrUrl} background={false} />

      <group ref={setModelGroup}>
        {/* Both arches — single combined model shown only in both-view */}
        <Suspense fallback={null}>
          <JawMesh url={jawModels.both_arches} opacity={1} visible={isBoth} rotation={BOTH_ROT} scale={SCALE} monochrome={monochrome} />
          {/* Heatmap overlay for both-arches model */}
          {heatmapMode !== 'none' && isBoth && (
            <FullJawHeatmap
              url={jawModels.both_arches}
              rotation={BOTH_ROT}
              scale={SCALE}
              active={true}
              mode={heatmapMode === 'occlusgram' ? 'occlusgram' : 'prep-reduction'}
              arch="both"
              step={occlusogramStep}
            />
          )}
          {isBoth && marginTeeth.length > 0 && (
            <MarginLine3D url={jawModels.both_arches} jaws={['upper', 'lower']} teeth={marginTeeth} selectedTooth={marginSelectedTooth} rotation={BOTH_ROT} scale={SCALE} />
          )}
        </Suspense>
        {/* Upper jaw — single-jaw view only */}
        <group position={upperPos}>
          {showUpper && marginTeeth.length > 0 && (
            <Suspense fallback={null}>
              <MarginLine3D url={jawModels.upper_treatment} jaws={['upper']} teeth={marginTeeth} selectedTooth={marginSelectedTooth} rotation={UPPER_ROT} scale={SCALE} />
            </Suspense>
          )}
          <JawMesh url={jawModels.upper_treatment}    opacity={uTrt.opacity} visible={!isBoth && uTrtVisible} rotation={UPPER_ROT} scale={SCALE} monochrome={monochrome} />
          <JawMesh url={jawModels.upper_pretreatment} opacity={uPre.opacity} visible={!isBoth && uPreVisible} rotation={UPPER_ROT} scale={SCALE} monochrome={monochrome} />
          <Suspense fallback={null}>
            {/* Temporarily disabled to avoid conflicts with ToothHeatmapOverlay
            <OcclusogramHeatmapOverlay url={jawModels.upper_treatment} jawType="upper" rotation={UPPER_ROT} scale={SCALE} active={isOcclusogramActive && showUpper && !isBoth} />
            */}
          </Suspense>
          {/* Full jaw heatmap overlay for active tools (single-jaw view only) */}
          {heatmapMode !== 'none' && showUpper && !isBoth && (
            <Suspense fallback={null}>
              <FullJawHeatmap
                url={heatmapMode === 'occlusgram' ? occUpperUrl : jawModels.upper_treatment}
                rotation={UPPER_ROT}
                scale={SCALE}
                active={true}
                mode={heatmapMode === 'occlusgram' ? 'occlusgram' : 'prep-reduction'}
                arch="upper"
                step={occlusogramStep}
              />
            </Suspense>
          )}
          {/* LOWER_TEETH derived from upper_treatment PLY (Lower.ply displayed as the upper slot) */}
          {(showUpper || isBoth) && showToothMarkers && (
            <Suspense fallback={null}>
              <ToothMarkers 
                plyUrl={jawModels.upper_treatment} 
                scale={SCALE} 
                rotation={UPPER_ROT} 
                jawType="lower" 
                visible
                heatmapMode={heatmapMode}
                toothHeatmapData={{}}
              />
            </Suspense>
          )}
        </group>

        {/* Lower jaw — single-jaw view only */}
        <group position={SINGLE_POS}>
          {showLower && marginTeeth.length > 0 && (
            <Suspense fallback={null}>
              <MarginLine3D url={jawModels.lower_treatment} jaws={['lower']} teeth={marginTeeth} selectedTooth={marginSelectedTooth} rotation={LOWER_ROT} scale={SCALE} />
            </Suspense>
          )}
          <JawMesh url={jawModels.lower_treatment}    opacity={lTrt.opacity} visible={!isBoth && lTrtVisible} rotation={LOWER_ROT} scale={SCALE} monochrome={monochrome} />
          <JawMesh url={jawModels.lower_pretreatment} opacity={lPre.opacity} visible={!isBoth && lPreVisible} rotation={LOWER_ROT} scale={SCALE} monochrome={monochrome} />
          <Suspense fallback={null}>
            {/* Temporarily disabled to avoid conflicts with ToothHeatmapOverlay
            <OcclusogramHeatmapOverlay url={jawModels.lower_treatment} jawType="lower" rotation={LOWER_ROT} scale={SCALE} active={isOcclusogramActive && showLower && !isBoth} />
            */}
          </Suspense>
          {/* Full jaw heatmap overlay for active tools (single-jaw view only) */}
          {heatmapMode !== 'none' && showLower && !isBoth && (
            <Suspense fallback={null}>
              <FullJawHeatmap
                url={heatmapMode === 'occlusgram' ? occLowerUrl : jawModels.lower_treatment}
                rotation={LOWER_ROT}
                scale={SCALE}
                active={true}
                mode={heatmapMode === 'occlusgram' ? 'occlusgram' : 'prep-reduction'}
                arch="lower"
                step={occlusogramStep}
              />
            </Suspense>
          )}
          {/* lower_treatment = Upper.ply (model swap) → label ADA #1-15 (upper arch) */}
          {(showLower || isBoth) && showToothMarkers && (
            <Suspense fallback={null}>
              <ToothMarkers 
                plyUrl={jawModels.lower_treatment} 
                scale={SCALE} 
                rotation={LOWER_ROT} 
                jawType="upper" 
                visible
                heatmapMode={heatmapMode}
                toothHeatmapData={{}}
              />
            </Suspense>
          )}
        </group>
      </group>

      <JawControls gizmoTarget={modelGroup} />
    </>
  );
}
