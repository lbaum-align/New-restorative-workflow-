import { Suspense } from "react";
import { Patient } from "../components/PatientList";
import Header from "../components/Header";
import { MultiLayerOption2 } from "../components/MultiLayerOption2";
import { ToolbarView } from "../components/ToolbarView";
import FaceliftHeader from "../components/facelift/FaceliftHeader";
import MultiLayerPanelFacelift from "../components/facelift/MultiLayerPanelFacelift";
import ToolbarViewFacelift from "../components/facelift/ToolbarViewFacelift";
import OcclusogramScaleFacelift from "../components/facelift/OcclusogramScaleFacelift";
import ReviewToolPanelFacelift from "../components/facelift/ReviewToolPanelFacelift";
import { MarginLinePanelFacelift, TrimPanelFacelift, ToolHintFacelift } from "../components/facelift/ViewToolPanelsFacelift";
import type { OccStep } from "../components/jaw-viewer/occlusogram";
import PrepQcToast from "../components/PrepQcToast";
import ToolHintToast from "../components/ToolHintToast";
import FloatingColorPicker from "../components/FloatingColorPicker";
import { motion, AnimatePresence } from "motion/react";
import ScanProgressBar from "../imports/ScanProgressBar";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import JawModelScene, { DEFAULT_BOTH_UPPER_POS, DEFAULT_BOTH_LOWER_POS } from "../components/jaw-viewer/JawModelScene";
import { PickRegistrar } from '../dev/PickRegistrar';

interface ScannedLayer {
  id: string;
  label: string;
  type: "treatment" | "bite" | "pre-treatment" | "additional";
  scannedJaws: {
    upper: boolean;
    lower: boolean;
    bite: boolean;
  };
}

interface MultiLayerViewProps {
  patient: Patient | null;
  onBack: () => void;
  onHome: () => void;
  onNavigateToMultiLayer?: () => void;
  onNavigateToView?: () => void;
  onNavigateToSummary?: () => void;
  onNavigateToRx?: () => void;
  scannedLayers?: ScannedLayer[];
  scanType?: string | null;
  selectedBiteOptions?: string[];
  /** Custom canvas background color (default: #E0EDF4) */
  canvasBg?: string;
  onCanvasBgChange?: (color: string) => void;
  uiVariant?: 'legacy' | 'facelift';
  onToggleUiVariant?: () => void;
}

// Prepped teeth offered by the margin line tool (FDI); module-level so the array is stable
const MARGIN_TEETH = ['17', '16', '46', '47'];
// Upper view (0) → upper preps, lower view (1) → lower preps, bite (2) → all
const MARGIN_TEETH_BY_VIEW = [['17', '16'], ['46', '47'], MARGIN_TEETH];

export default function MultiLayerView({ patient, onBack, onHome, onNavigateToMultiLayer, onNavigateToView, onNavigateToSummary, onNavigateToRx, scannedLayers, scanType, selectedBiteOptions, canvasBg = '#E0EDF4', onCanvasBgChange, uiVariant = 'legacy', onToggleUiVariant }: MultiLayerViewProps) {
  // Determine if this is a crown workflow
  const isCrownWorkflow = scanType === 'crown';
  const isImplantWorkflow = scanType === 'implantPlanning';

  // Generate default complete layers for Crown and Implant-based workflows
  // This ensures the view always shows all necessary scans as if the full flow was completed
  // Memoized to prevent new array references on every render which would cause infinite update loops
  const effectiveLayers: ScannedLayer[] = useMemo(() => {
    if (isCrownWorkflow) {
      // Crown workflow ALWAYS shows the complete model regardless of scan state
      // Both pre-treatment and treatment have upper + lower fully available
      return [
        {
          id: 'default-pretreatment',
          label: 'Pre-treatment',
          type: 'pre-treatment' as const,
          scannedJaws: { upper: true, lower: true, bite: false },
        },
        {
          id: 'default-treatment',
          label: 'Treatment scan',
          type: 'treatment' as const,
          scannedJaws: { upper: true, lower: true, bite: false },
        },
      ];
    }

    if (isImplantWorkflow) {
      // Implant-based workflow ALWAYS shows the complete model regardless of scan state
      // Same pattern as Crown: hardcoded layers, no merging with scanned data
      return [
        {
          id: 'default-pretreatment',
          label: 'Pre-treatment',
          type: 'pre-treatment' as const,
          scannedJaws: { upper: true, lower: true, bite: false },
        },
        {
          id: 'default-treatment',
          label: 'Treatment scan',
          type: 'treatment' as const,
          scannedJaws: { upper: true, lower: true, bite: false },
        },
        {
          id: 'default-additional',
          label: 'Emergence profile',
          type: 'additional' as const,
          scannedJaws: { upper: false, lower: true, bite: false },
        },
      ];
    }

    // For other workflows, just use whatever was scanned
    return scannedLayers || [];
  }, [isCrownWorkflow, isImplantWorkflow, scannedLayers]);
  
  // For implant-based and crown workflows, start with lower arch view selected
  const hasLowerScans = effectiveLayers.some(layer => layer.scannedJaws.lower);
  const [selectedView, setSelectedView] = useState(hasLowerScans ? 1 : 2); // 0 = upper, 1 = lower, 2 = both jaws
  const [opacityValues, setOpacityValues] = useState({ upperOpacity: 1.0, lowerOpacity: 1.0 });
  
  // Track active tool from toolbar (1=Review, 2=Occlusogram, 3=Margin Line, 4=Prep QC, 5=Trim)
  const [activeTool, setActiveTool] = useState<number | null>(null);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(false);
  // Monochrome is independent of the active tool — can stack with occlusogram or be solo
  const [isMonochromeActive, setIsMonochromeActive] = useState(false);
  
  // When a tool is active, only show treatment scan (hide pre-treatment and additional)
  const isToolActive = activeTool !== null;
  
  // Prep QC (tool 4) is special - shows both pre-treatment and treatment layers
  const isPrepQCActive = activeTool === 4;

  const prepQCVariant = 1 as const;

  // ── Prep QC unavailable (legacy UI) — testing how its toast sits next to an expanded toolbar ──
  // 0 = today: fixed at top center, and the expanded toolbar simply covers it
  // 5 = flex top + hug: half the overlap is taken by sliding left, half by narrowing from the right
  // 4 = 14px toolbar labels; the toast and bar stay fixed at top center like today, relying on the narrower toolbar
  // 1 = top center; slides left to stay clear of the toolbar as it expands, narrowing only at the left edge
  // 2 = top center over the full width, dropping below the toolbar whenever the two would overlap
  // 3 = top center; the left edge stays put and the toast narrows from the right, wrapping its text, as the toolbar reaches it
  // 6 = 24px rules: keeps 24px from the toolbar by sliding left, stops at a set left x, then hugs (wraps) in place
  const [prepQcDisabled, setPrepQcDisabled] = useState(true);
  const [prepQcToastOption, setPrepQcToastOption] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(6);
  const [isPrepQcToastVisible, setIsPrepQcToastVisible] = useState(false);
  const [toolbarSize, setToolbarSize] = useState({ width: 0, height: 0 });
  const [canvasWidth, setCanvasWidth] = useState(0);
  // Facelift View tools
  const [occlusogramStep, setOcclusogramStep] = useState<OccStep>(0.1);
  const [marginTooth, setMarginTooth] = useState(MARGIN_TEETH[0]);
  const marginTeeth = MARGIN_TEETH_BY_VIEW[selectedView] ?? MARGIN_TEETH;
  useEffect(() => {
    if (!marginTeeth.includes(marginTooth)) setMarginTooth(marginTeeth[0]);
  }, [marginTeeth, marginTooth]);
  // Teeth whose margin line is drawn on the 3D model (owned by the margin panel)
  const [marginLineTeeth, setMarginLineTeeth] = useState<string[]>([]);
  // Facelift toolbar box + hint width, so the hint can drop below the toolbar instead of covering it
  const [faceliftToolbarBox, setFaceliftToolbarBox] = useState({ width: 0, height: 0 });
  const faceliftToolbarObserver = useRef<ResizeObserver | null>(null);
  const faceliftToolbarEl = useRef<HTMLDivElement | null>(null);
  const measureFaceliftToolbar = useCallback(() => {
    const el = faceliftToolbarEl.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setFaceliftToolbarBox(b => (b.width === width && b.height === height ? b : { width, height }));
  }, []);
  const faceliftToolbarRef = useCallback((el: HTMLDivElement | null) => {
    faceliftToolbarObserver.current?.disconnect();
    faceliftToolbarEl.current = el;
    if (!el) return;
    const ro = new ResizeObserver(measureFaceliftToolbar);
    ro.observe(el);
    faceliftToolbarObserver.current = ro;
    measureFaceliftToolbar();
  }, [measureFaceliftToolbar]);
  // Width of the top-center stack (tool toast + post-processing bar), tracked as its content changes
  const [faceliftHintWidth, setFaceliftHintWidth] = useState(0);
  const faceliftHintObserver = useRef<ResizeObserver | null>(null);
  const faceliftHintRef = useCallback((el: HTMLDivElement | null) => {
    faceliftHintObserver.current?.disconnect();
    if (!el) return;
    const ro = new ResizeObserver(() => setFaceliftHintWidth(el.offsetWidth));
    ro.observe(el);
    faceliftHintObserver.current = ro;
  }, []);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [showPlacementGuides, setShowPlacementGuides] = useState(false);
  // H hides the prototype panels (Prep QC options, jaw position, guides) to show the screen clean
  const [hideOptionPanels, setHideOptionPanels] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && !e.repeat) setHideOptionPanels(v => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  // Left stop for option 6 — tunable from the options panel, capped at x 500px
  const LEFT_STOP_MAX = 500;
  const [leftStopX, setLeftStopX] = useState(LEFT_STOP_MAX);
  const prepQcToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The Figma toast's natural width; it wraps to two lines when squeezed narrower
  const PREP_QC_TOAST_WIDTH = 594;
  const POST_PROCESSING_BAR_WIDTH = 264;
  // The toast and the post-processing bar are tested one at a time: showing one clears the other
  const showPrepQcToast = useCallback(() => {
    setIsPostProcessing(false);
    setPostProcessingProgress(0);
    setIsPrepQcToastVisible(true);
    if (prepQcToastTimer.current) clearTimeout(prepQcToastTimer.current);
    prepQcToastTimer.current = setTimeout(() => setIsPrepQcToastVisible(false), 5000);
  }, []);
  useEffect(() => () => { if (prepQcToastTimer.current) clearTimeout(prepQcToastTimer.current); }, []);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setCanvasWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ── Option 6 placement rules ──
  // EDGE: the canvas inset the toolbar and left panel sit at (top-4 / left-4 / right-4)
  // GAP: the space always kept between the overlay and its neighbours
  const EDGE = 16;
  const GAP = 24;
  // The overlay's right edge may reach this x: 24px short of the toolbar's left edge
  const pushRightLimit = canvasWidth - EDGE - toolbarSize.width - GAP;
  // The overlay's left edge may be pushed back to this x and no further
  const pushLeftStop = leftStopX;
  /**
   * Where a top-center overlay sits, given the toolbar's current size, for each option:
   * 0 = today: fixed at top center whatever the toolbar does — it ends up underneath an expanded toolbar
   * 5 = 1 and 3 combined: the overlap is split, half absorbed by sliding left and half by narrowing
   * 4 = same fixed spot as today; only the toolbar labels shrink to 14px
   * 1 = slides left to stay 16px clear of the toolbar, narrowing only at the left edge
   * 2 = stays centered and drops below the toolbar once they would overlap
   * 3 = left edge stays put; the right edge pulls back so the content wraps tighter (min 220px)
   * 6 = 24px rules: centered while it fits; slides left to keep 24px from the toolbar; stops at the left
   *     stop x and hugs (wraps) from there — it never moves below the toolbar
   */
  const placeTopCenter = (naturalWidth: number, option: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
    if (option === 6) {
      const centeredLeft = (canvasWidth - naturalWidth) / 2;
      const slidLeft = Math.min(centeredLeft, pushRightLimit - naturalWidth);
      if (slidLeft >= pushLeftStop) return { left: slidLeft, width: naturalWidth, top: EDGE };
      return { left: pushLeftStop, width: Math.max(0, pushRightLimit - pushLeftStop), top: EDGE };
    }
    const rightLimit = canvasWidth - 16 - toolbarSize.width - 16;
    const fullWidth = Math.min(naturalWidth, canvasWidth - 32);
    const centeredLeft = Math.max(16, (canvasWidth - fullWidth) / 2);
    if (option === 0 || option === 4) return { left: centeredLeft, width: fullWidth, top: 16 };
    if (option === 1) {
      const width = Math.max(0, Math.min(naturalWidth, rightLimit - 16));
      return { left: Math.max(16, Math.min((canvasWidth - width) / 2, rightLimit - width)), width, top: 16 };
    }
    if (option === 5) {
      const overlap = Math.max(0, centeredLeft + fullWidth - rightLimit);
      const left = Math.max(16, centeredLeft - overlap / 2);
      return { left, width: Math.max(220, Math.min(fullWidth, rightLimit - left)), top: 16 };
    }
    if (option === 2) {
      const collides = centeredLeft + fullWidth > rightLimit;
      return { left: centeredLeft, width: fullWidth, top: collides ? 16 + toolbarSize.height + 16 : 16 };
    }
    return { left: centeredLeft, width: Math.max(220, Math.min(fullWidth, rightLimit - centeredLeft)), top: 16 };
  };
  
  // Trim (tool 5) is special - shows layer selection
  const isTrimActive = activeTool === 5;
  const [trimSelectedLayer, setTrimSelectedLayer] = useState<'pre-treatment' | 'treatment'>('treatment');
  const isOcclusogramActive = activeTool === 2;
  const [occlusogramSelectedLayer, setOcclusogramSelectedLayer] = useState<'pre-treatment' | 'treatment' | 'additional'>('treatment');
  
  // Initialize layer states with default values based on scannedLayers
  const [layerStates, setLayerStates] = useState<{
    pretreatment?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
    treatment?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
    additional?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
  }>(() => {
    const initialStates: {
      pretreatment?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
      treatment?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
      additional?: { upper: number; lower: number; upperVisible: boolean; lowerVisible: boolean };
    } = {};
    
    const pretreatmentLayer = effectiveLayers.find(layer => layer.type === 'pre-treatment');
    const treatmentLayer = effectiveLayers.find(layer => layer.type === 'treatment' || layer.label === 'Treatment scan');
    const additionalLayer = effectiveLayers.find(layer => layer.type === 'additional');
    
    if (pretreatmentLayer) {
      initialStates.pretreatment = { 
        upper: 50, 
        lower: 50, 
        upperVisible: pretreatmentLayer.scannedJaws.upper ?? true, 
        lowerVisible: pretreatmentLayer.scannedJaws.lower ?? true 
      };
    }
    if (treatmentLayer) {
      initialStates.treatment = { 
        upper: 50, 
        lower: 50, 
        upperVisible: treatmentLayer.scannedJaws.upper ?? true, 
        lowerVisible: treatmentLayer.scannedJaws.lower ?? true 
      };
    }
    if (additionalLayer) {
      initialStates.additional = { 
        upper: 50, 
        lower: 50, 
        upperVisible: additionalLayer.scannedJaws.upper ?? true, 
        lowerVisible: additionalLayer.scannedJaws.lower ?? true 
      };
    }
    
    // Ensure we always have at least one layer visible for testing
    if (!initialStates.pretreatment && !initialStates.treatment && !initialStates.additional) {
      initialStates.treatment = {
        upper: 100,
        lower: 100,
        upperVisible: true,
        lowerVisible: true
      };
    }
    
    return initialStates;
  });
  // const [multiLayerOption, setMultiLayerOption] = useState<1 | 2>(1); // Backup: Option 1 available but hidden

  // Ensure additional layer state exists when Prep QC is activated
  useEffect(() => {
    if (isPrepQCActive && !layerStates.additional) {
      setLayerStates(prev => ({
        ...prev,
        additional: { upper: 50, lower: 50, upperVisible: true, lowerVisible: true }
      }));
    }
  }, [isPrepQCActive]);

  // Jaw position adjustment — Both view
  const [showToothMarkers, setShowToothMarkers] = useState(false);
  
  // Tooth markers are controlled independently by 'T' key, not by heatmap tools

  // 'T' key also toggles tooth markers
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 't' && !e.repeat) setShowToothMarkers(v => !v); };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, []);

  const [isJawMoveMode, setIsJawMoveMode] = useState(false);
  const [upperJawPos, setUpperJawPos] = useState<[number, number, number]>([...DEFAULT_BOTH_UPPER_POS]);
  const [lowerJawPos, setLowerJawPos] = useState<[number, number, number]>([...DEFAULT_BOTH_LOWER_POS]);
  // Jaw position adjustment — Single upper view
  const [isUpperSingleMoveMode, setIsUpperSingleMoveMode] = useState(false);
  const [upperSinglePos, setUpperSinglePos] = useState<[number, number, number]>([0, 0, 0]);
  const jawStep = 0.05;
  const nudgeUpper = useCallback((dx: number, dy: number, dz: number) => {
    setUpperJawPos(([x, y, z]) => [x + dx, y + dy, z + dz]);
  }, []);
  const nudgeLower = useCallback((dx: number, dy: number, dz: number) => {
    setLowerJawPos(([x, y, z]) => [x + dx, y + dy, z + dz]);
  }, []);
  const nudgeUpperSingle = useCallback((dx: number, dy: number, dz: number) => {
    setUpperSinglePos(([x, y, z]) => [x + dx, y + dy, z + dz]);
  }, []);
  const copyJawValues = useCallback(() => {
    const text = `Upper: [${upperJawPos.map(v => v.toFixed(2)).join(', ')}]  Lower: [${lowerJawPos.map(v => v.toFixed(2)).join(', ')}]`;
    navigator.clipboard.writeText(text).catch(() => {});
  }, [upperJawPos, lowerJawPos]);
  const copyUpperSingleValues = useCallback(() => {
    const text = `Upper single: [${upperSinglePos.map(v => v.toFixed(2)).join(', ')}]`;
    navigator.clipboard.writeText(text).catch(() => {});
  }, [upperSinglePos]);

  // Post-processing progress bar state
  const [postProcessingProgress, setPostProcessingProgress] = useState(0);
  const [isPostProcessing, setIsPostProcessing] = useState(true);
  // Bumped by "Replay" in the options panel to run post processing again
  const [postProcessingRun, setPostProcessingRun] = useState(0);
  const replayPostProcessing = () => {
    setIsPrepQcToastVisible(false);
    setPostProcessingProgress(0);
    setIsPostProcessing(true);
    setPostProcessingRun(n => n + 1);
  };

  // Simulate post-processing progress
  useEffect(() => {
    if (isPostProcessing) {
      const duration = 10000;
      const interval = 50;
      const steps = duration / interval;
      const increment = 100 / steps;
      
      const timer = setInterval(() => {
        setPostProcessingProgress(prev => {
          const next = prev + increment;
          if (next >= 100) {
            clearInterval(timer);
            setIsPostProcessing(false);
            return 100;
          }
          return next;
        });
      }, interval);
      
      return () => clearInterval(timer);
    }
  }, [isPostProcessing, postProcessingRun]);

  // Legacy UI: the post-processing bar follows the selected toast option too (never shown together with the toast)
  const postProcessingBarPlace = placeTopCenter(POST_PROCESSING_BAR_WIDTH, prepQcToastOption);
  const prepQcToastPlace = placeTopCenter(PREP_QC_TOAST_WIDTH, prepQcToastOption);

  // Toolbar collapse/expand animates without reliable ResizeObserver callbacks:
  // re-measure it while the top-center stack (tool toast / post-processing bar) is on screen
  const isFaceliftTopStackVisible = uiVariant === 'facelift' && (activeTool === 3 || activeTool === 5 || isPostProcessing);
  useEffect(() => {
    if (!isFaceliftTopStackVisible) return;
    measureFaceliftToolbar();
    const id = window.setInterval(measureFaceliftToolbar, 150);
    return () => window.clearInterval(id);
  }, [isFaceliftTopStackVisible, isToolbarCollapsed, measureFaceliftToolbar]);

  // Instruction toast while Trim (5) or Margin line (3) is active; it gives way to the bar and the Prep QC toast
  const toolHint =
    activeTool === 5 ? { title: 'Select the layer you want to trim', width: 390 } :
    activeTool === 3 ? { title: 'Tap on tooth 17 to detect the margin line', width: 472 } :
    null;
  const isToolHintVisible = !!toolHint && !isPostProcessing && !isPrepQcToastVisible;
  const toolHintPlace = placeTopCenter(toolHint?.width ?? 390, prepQcToastOption);
  const OVERLAY_Z = 30;
  // Spec readout for whichever top overlay is showing
  const activeOverlay =
    isPrepQcToastVisible ? { name: 'Prep QC toast', place: prepQcToastPlace, z: 30 } :
    isPostProcessing ? { name: 'Post processing', place: postProcessingBarPlace, z: 10 } :
    isToolHintVisible ? { name: activeTool === 5 ? 'Trim toast' : 'Margin line toast', place: toolHintPlace, z: OVERLAY_Z } :
    null;

  // Handle bite click
  const handleBiteClick = useCallback((bite: string) => {
    // When a bite is clicked, switch to "both" view
    setSelectedView(2);
  }, []);

  return (
    <div className="flex flex-col h-screen w-full" style={{ background: uiVariant === 'facelift' ? '#f4f4f4' : canvasBg }}>
      {uiVariant === 'facelift' ? (
        <FaceliftHeader
          activeStep={2}
          uiVariant={uiVariant}
          onToggleUiVariant={onToggleUiVariant}
          onNavigateToRx={onNavigateToRx}
          onNavigateToScan={onNavigateToMultiLayer}
          onNavigateToView={onNavigateToView}
          onNavigateToSummary={onNavigateToSummary}
          canvasBg={canvasBg}
          onCanvasBgChange={onCanvasBgChange}
        />
      ) : (
        <Header
          activeSteps={{ search: true }}
          onStepToggle={(step) => {
            if (step === 'email') {
              onNavigateToSummary?.();
            } else if (step === 'rx') {
              onNavigateToRx?.();
            } else if (step === 'stepIcon') {
              onNavigateToMultiLayer?.();
            }
          }}
          onNavigateToRx={onNavigateToRx}
          onNavigateToScan={onNavigateToMultiLayer}
          onNavigateToView={onNavigateToView}
          onNavigateToSummary={onNavigateToSummary}
          canvasBg={canvasBg}
          onCanvasBgChange={onCanvasBgChange}
          uiVariant={uiVariant}
          onToggleUiVariant={onToggleUiVariant}
        />
      )}

      {/* Main content area */}
      <div ref={canvasRef} className="flex-1 relative p-6" style={{ background: uiVariant === 'facelift' ? '#f4f4f4' : canvasBg }}>
        {/* Multi Layer Panel - Top Left, next to toolbar */}
        <div className="absolute top-4 left-4 z-10">
          {uiVariant === 'facelift' ? (
            <MultiLayerPanelFacelift
              selectedView={selectedView}
              onViewChange={setSelectedView}
              scannedLayers={effectiveLayers}
              layerStates={layerStates}
              onLayerStatesChange={setLayerStates}
              selectedBiteOptions={selectedBiteOptions}
              onBiteClick={handleBiteClick}
              collapsed={activeTool === 3}
            />
          ) : (
            <MultiLayerOption2
              onViewChange={setSelectedView}
              onSliderChange={setOpacityValues}
              onLayerStatesChange={setLayerStates}
              scannedLayers={effectiveLayers}
              isViewTab={true}
              simplifiedMode={activeTool === 1 || activeTool === 3}
              selectedView={selectedView}
              prepQCMode={isPrepQCActive}
              prepQCVariant={prepQCVariant}
              trimMode={isTrimActive}
              onTrimLayerChange={setTrimSelectedLayer}
              occlusogramMode={isOcclusogramActive}
              onOcclusogramLayerChange={setOcclusogramSelectedLayer}
              selectedBiteOptions={selectedBiteOptions}
              onBiteClick={handleBiteClick}
              isDentures={scanType === "dentures"}
            />
          )}
        </div>
        

        {/* Post-processing Progress Bar - Top Center, aligned with panels */}
        {/* Facelift: the post-processing bar lives in the top-center stack below */}
        {isPostProcessing && (uiVariant === 'facelift' ? null : (
          // Legacy UI: placed by the selected toast option, so it reacts to the toolbar expanding the same way
          <motion.div
            className={`absolute ${prepQcToastOption === 0 ? 'z-[5]' : 'z-10'}`}
            initial={false}
            animate={{ ...postProcessingBarPlace, opacity: postProcessingProgress >= 100 ? 0 : 1 }}
            transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
          >
            <ScanProgressBar progress={postProcessingProgress} label="Post processing" />
          </motion.div>
        ))}
        
        {/* ToolbarView - Top Right */}
        <div className={uiVariant === 'facelift' ? "absolute top-4 right-4 bottom-4 z-10 flex flex-col items-end gap-4 pointer-events-none" : "absolute top-4 right-4 z-10"}>
          {uiVariant === 'facelift' ? (
            <>
            <div ref={faceliftToolbarRef} className="pointer-events-auto">
            <ToolbarViewFacelift
              activeTool={activeTool}
              isMonochromeActive={isMonochromeActive}
              onToolClick={(toolId) => {
                if (toolId === 0) {
                  setIsMonochromeActive(v => !v);
                } else {
                  setActiveTool(prev => prev === toolId ? null : toolId);
                }
              }}
              isCollapsed={isToolbarCollapsed}
              onToggleCollapse={() => setIsToolbarCollapsed(v => !v)}
              isDentures={scanType === "dentures"}
            />
            </div>
            {/* Review Tool → camera NIRI side panel */}
            {activeTool === 1 && (
              <div className="pointer-events-auto flex-1 min-h-0">
                <ReviewToolPanelFacelift />
              </div>
            )}
            </>
          ) : (
            <ToolbarView
              onActiveToolChange={setActiveTool}
              onMonochromeChange={setIsMonochromeActive}
              isDentures={scanType === "dentures"}
              prepQcDisabled={prepQcDisabled}
              onDisabledToolClick={showPrepQcToast}
              onToolbarSizeChange={setToolbarSize}
              smallLabels
            />
          )}
        </div>

        {/* Option 6 guides: the two limits the toast and post-processing bar are kept within */}
        {uiVariant !== 'facelift' && prepQcToastOption === 6 && showPlacementGuides && !hideOptionPanels && (
          <div className="absolute inset-0 pointer-events-none z-40">
            {[
              { x: pushLeftStop, label: `Left stop · x ${pushLeftStop}px` },
              { x: pushRightLimit, label: `Right limit · toolbar − ${GAP}px` },
            ].map(g => (
              <div key={g.label} className="absolute top-0 bottom-0" style={{ left: g.x, borderLeft: '1px dashed #D43F58' }}>
                <span className="absolute text-[10px] font-medium text-white bg-[#D43F58] px-1.5 py-0.5 rounded whitespace-nowrap" style={{ top: 4, left: 4 }}>
                  {g.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Facelift top-center stack: tool instruction toast + post-processing bar.
            Centered at the top; drops below the toolbar (16px gap) only when it would collide with it,
            re-measured whenever the toolbar collapses/expands or the stack's content changes. */}
        {isFaceliftTopStackVisible && (() => {
          const EDGE_GAP = 16;
          const toolbarLeft = canvasWidth - EDGE_GAP - faceliftToolbarBox.width;
          const stackRight = (canvasWidth + faceliftHintWidth) / 2;
          const top = stackRight + EDGE_GAP > toolbarLeft ? EDGE_GAP + faceliftToolbarBox.height + EDGE_GAP : EDGE_GAP;
          return (
            <div
              className="absolute left-0 right-0 flex justify-center pointer-events-none"
              style={{ zIndex: OVERLAY_Z, top, transition: 'top 0.2s ease-out' }}
            >
              <div ref={faceliftHintRef} className="flex flex-col items-center gap-[8px]">
                {(activeTool === 3 || activeTool === 5) && (
                  <motion.div key={`hint-${activeTool}`} className="pointer-events-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                    <ToolHintFacelift>
                      {activeTool === 3
                        ? <>Tap on <span className="underline">tooth {marginTooth}</span> to detect the margin line.</>
                        : 'Select the layer you want to trim'}
                    </ToolHintFacelift>
                  </motion.div>
                )}
                {isPostProcessing && (
                  <div
                    className="w-[264px] pointer-events-auto"
                    style={{ opacity: postProcessingProgress >= 100 ? 0 : 1, transition: 'opacity 0.5s ease' }}
                  >
                    <ScanProgressBar progress={postProcessingProgress} label="Post processing" />
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Margin line / Trim panels — bottom left (facelift) */}
        {/* Kept mounted so drawn margin lines survive closing the tool */}
        {uiVariant === 'facelift' && (
          <div className={`absolute bottom-4 left-4 z-20 ${activeTool === 3 ? '' : 'hidden'}`}>
            <MarginLinePanelFacelift
              teeth={marginTeeth}
              tooth={marginTooth}
              onToothChange={setMarginTooth}
              onDone={() => setActiveTool(null)}
              onLinesChange={setMarginLineTeeth}
            />
          </div>
        )}
        {uiVariant === 'facelift' && activeTool === 5 && (
          <div className="absolute bottom-4 left-4 z-20">
            <TrimPanelFacelift
              layerLabel={trimSelectedLayer === 'pre-treatment' ? 'Pre-treatment' : 'Treatment scan'}
              onClose={() => setActiveTool(null)}
            />
          </div>
        )}

        <AnimatePresence>
          {uiVariant !== 'facelift' && isToolHintVisible && toolHint && (
            <motion.div
              key="tool-hint-toast"
              className="absolute"
              style={{ zIndex: OVERLAY_Z }}
              initial={{ ...toolHintPlace, opacity: 0, y: -12 }}
              animate={{ ...toolHintPlace, opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
            >
              <ToolHintToast title={toolHint.title} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Prep QC unavailable toast — legacy UI only */}
        {uiVariant !== 'facelift' && (
          <AnimatePresence>
            {isPrepQcToastVisible && (
              <motion.div
                key="prep-qc-toast"
                className={`absolute ${prepQcToastOption === 0 ? 'z-[5]' : 'z-30'}`}
                initial={{ ...prepQcToastPlace, opacity: 0, y: -12 }}
                animate={{ ...prepQcToastPlace, opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
              >
                <PrepQcToast onClose={() => setIsPrepQcToastVisible(false)} />
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Prep QC options switcher — legacy UI only, draggable */}
        {uiVariant !== 'facelift' && !hideOptionPanels && (
          <motion.div
            drag
            dragMomentum={false}
            dragElastic={0}
            className="absolute bottom-4 right-4 z-[60] flex flex-col items-start gap-1 bg-white/90 backdrop-blur-sm rounded-[16px] px-3 py-2 shadow-lg border border-black/8 cursor-grab active:cursor-grabbing"
          >
            <div className="w-8 h-1 rounded-full bg-black/15 mb-0.5 self-center" />
            <span className="text-[10px] text-[#8a8a8a] font-medium">Prep QC:</span>
            <div className="flex items-center gap-1">
              {([true, false] as const).map(disabled => (
                <button
                  key={String(disabled)}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => { setPrepQcDisabled(disabled); if (!disabled) setIsPrepQcToastVisible(false); }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    prepQcDisabled === disabled ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {disabled ? 'Unavailable' : 'Available'}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-[#8a8a8a] font-medium">Toast:</span>
            <div className="flex items-center gap-1">
              {([0, 1, 2, 3, 4, 5, 6] as const).map(option => (
                <button
                  key={option}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setPrepQcToastOption(option)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    prepQcToastOption === option ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {option === 0 ? '0 · Today' : option === 1 ? '1 · Flex top' : option === 2 ? '2 · Drops down' : option === 3 ? '3 · Hug text' : option === 4 ? '4 · Small labels' : option === 5 ? '5 · Flex + hug' : '6 · 24px rules'}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-[#8a8a8a] font-medium">Show:</span>
            <div className="flex items-center gap-1">
              <button
                onPointerDown={e => e.stopPropagation()}
                onClick={showPrepQcToast}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  isPrepQcToastVisible ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                }`}
              >
                Prep QC toast
              </button>
              <button
                onPointerDown={e => e.stopPropagation()}
                onClick={replayPostProcessing}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  isPostProcessing ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                }`}
              >
                {isPostProcessing ? `Post processing · ${Math.round(postProcessingProgress)}%` : 'Post processing (10s)'}
              </button>
              {prepQcToastOption === 6 && (
                <button
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setShowPlacementGuides(v => !v)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    showPlacementGuides ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  Guides
                </button>
              )}
            </div>
            {prepQcToastOption === 6 && (
              <>
                <span className="text-[10px] text-[#8a8a8a] font-medium">Left stop:</span>
                <div className="flex items-center gap-1">
                  {([-20, 20] as const).map(step => (
                    <button
                      key={step}
                      onPointerDown={e => e.stopPropagation()}
                      onClick={() => setLeftStopX(x => Math.min(LEFT_STOP_MAX, Math.max(EDGE, x + step)))}
                      className="w-7 py-1 rounded-full text-[11px] font-medium text-[#3E3D40] hover:bg-gray-100"
                    >
                      {step < 0 ? '−' : '+'}
                    </button>
                  ))}
                  <span className="text-[11px] font-medium text-[#3E3D40] tabular-nums">x {leftStopX}px</span>
                </div>
                <span className="text-[10px] text-[#8a8a8a] font-medium">Spec{activeOverlay ? ` · ${activeOverlay.name}` : ''}:</span>
                <span className="text-[11px] font-medium text-[#3E3D40] tabular-nums">
                  {activeOverlay
                    ? `x ${Math.round(activeOverlay.place.left)} · y ${Math.round(activeOverlay.place.top)} · w ${Math.round(activeOverlay.place.width)} · z ${activeOverlay.z}`
                    : 'Nothing showing'}
                </span>
              </>
            )}
          </motion.div>
        )}

        {/* Jaw Position Panel — bottom-left, single upper view */}
        {selectedView === 0 && !hideOptionPanels && (
          <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2 rounded-lg bg-white/95 p-3 shadow-md min-w-[200px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">Upper Jaw Position</span>
              <button
                type="button"
                onClick={() => setIsUpperSingleMoveMode(v => !v)}
                className={`rounded px-2 py-1 text-xs font-medium ${isUpperSingleMoveMode ? 'bg-[#009ACE] text-white' : 'bg-slate-200 text-slate-700'}`}
              >
                {isUpperSingleMoveMode ? 'ON' : 'OFF'}
              </button>
            </div>
            {isUpperSingleMoveMode && (
              <>
                <div className="text-[11px] text-slate-600 font-mono">
                  {`(${upperSinglePos.map(v => v.toFixed(2)).join(', ')})`}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(-jawStep, 0, 0)}>X−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(0, 0, jawStep)}>Z+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(jawStep, 0, 0)}>X+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(0, -jawStep, 0)}>Y−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(0, 0, -jawStep)}>Z−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpperSingle(0, jawStep, 0)}>Y+</button>
                </div>
                <div className="flex gap-1 mt-1">
                  <button
                    type="button"
                    className="flex-1 rounded bg-slate-100 px-2 py-1 text-xs hover:bg-slate-200"
                    onClick={() => setUpperSinglePos([0, 0, 0])}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="flex-1 rounded bg-[#009ACE] text-white px-2 py-1 text-xs hover:bg-[#007aaf]"
                    onClick={copyUpperSingleValues}
                  >
                    Copy Values
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Jaw Position Panel — bottom-left, only in Both view */}
        {selectedView === 2 && !hideOptionPanels && (
          <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2 rounded-lg bg-white/95 p-3 shadow-md min-w-[200px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">Jaw Position</span>
              <button
                type="button"
                onClick={() => setIsJawMoveMode(v => !v)}
                className={`rounded px-2 py-1 text-xs font-medium ${isJawMoveMode ? 'bg-[#009ACE] text-white' : 'bg-slate-200 text-slate-700'}`}
              >
                {isJawMoveMode ? 'ON' : 'OFF'}
              </button>
            </div>

            {isJawMoveMode && (
              <>
                {/* Upper jaw */}
                <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mt-1">Upper Jaw</div>
                <div className="text-[11px] text-slate-600 font-mono">
                  {`(${upperJawPos.map(v => v.toFixed(2)).join(', ')})`}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(-jawStep, 0, 0)}>X−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(0, 0, jawStep)}>Z+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(jawStep, 0, 0)}>X+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(0, -jawStep, 0)}>Y−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(0, 0, -jawStep)}>Z−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeUpper(0, jawStep, 0)}>Y+</button>
                </div>

                {/* Lower jaw */}
                <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mt-1">Lower Jaw</div>
                <div className="text-[11px] text-slate-600 font-mono">
                  {`(${lowerJawPos.map(v => v.toFixed(2)).join(', ')})`}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(-jawStep, 0, 0)}>X−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(0, 0, jawStep)}>Z+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(jawStep, 0, 0)}>X+</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(0, -jawStep, 0)}>Y−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(0, 0, -jawStep)}>Z−</button>
                  <button type="button" className="rounded bg-slate-100 px-1.5 py-1 text-xs hover:bg-slate-200" onClick={() => nudgeLower(0, jawStep, 0)}>Y+</button>
                </div>

                <div className="flex gap-1 mt-1">
                  <button
                    type="button"
                    className="flex-1 rounded bg-slate-100 px-2 py-1 text-xs hover:bg-slate-200"
                    onClick={() => { setUpperJawPos([...DEFAULT_BOTH_UPPER_POS]); setLowerJawPos([...DEFAULT_BOTH_LOWER_POS]); }}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="flex-1 rounded bg-[#009ACE] text-white px-2 py-1 text-xs hover:bg-[#007aaf]"
                    onClick={copyJawValues}
                  >
                    Copy Values
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Occlusogram color scale — bottom center (facelift) */}
        {/* Same Figma scale serves Prep QC reduction (mm), as in the View page frames */}
        {uiVariant === 'facelift' && (isOcclusogramActive || isPrepQCActive) && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
            <OcclusogramScaleFacelift step={occlusogramStep} onStepChange={setOcclusogramStep} />
          </div>
        )}

        {/* 3D Canvas — renders PLY jaw models based on view and layer states */}
        <div className="absolute inset-0">
          <Canvas
            camera={{ position: [0, -2, 4.5], fov: 40, near: 0.01, far: 1000, up: [0, 1, 0] }}
            gl={{
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.85,
            }}
            style={{ touchAction: 'none', background: 'transparent' }}
            dpr={typeof window !== 'undefined' ? window.devicePixelRatio : 1}
          >
            <PickRegistrar label="Multi-layer viewer" source="src/flow/MultiLayerView.tsx" />
            <Suspense fallback={null}>
              <JawModelScene
                selectedView={selectedView}
                layerStates={layerStates}
                isToolActive={isToolActive}
                isPrepQCActive={isPrepQCActive}
                isTrimActive={isTrimActive}
                trimSelectedLayer={trimSelectedLayer}
                monochrome={isMonochromeActive}
                isOcclusogramActive={isOcclusogramActive}
                occlusogramSelectedLayer={occlusogramSelectedLayer}
                isPrepReductionActive={activeTool === 4}
                occlusogramStep={occlusogramStep}
                singleUpperPos={upperSinglePos}
                showToothMarkers={showToothMarkers}
                marginTeeth={marginLineTeeth}
                marginSelectedTooth={activeTool === 3 ? marginTooth : undefined}
              />
            </Suspense>
          </Canvas>
        </div>

      </div>

      {uiVariant !== 'facelift' && onCanvasBgChange && (
        <FloatingColorPicker currentColor={canvasBg ?? '#E0EDF4'} onColorChange={onCanvasBgChange} />
      )}
    </div>
  );
}