import FaceliftHeader from "../components/facelift/FaceliftHeader";
import ToolbarScanFacelift from "../components/facelift/ToolbarScanFacelift";
import { PrepEditPanelFacelift, TrimPanelFacelift } from "../components/facelift/ViewToolPanelsFacelift";
import JawSelectorFacelift from "../components/facelift/JawSelectorFacelift";
import SwapPanelFacelift, { SWAP_PANEL_CHROME, SWAP_PANEL_ROW, type BiteSources } from "../components/facelift/SwapPanelFacelift";
import { slotPosition, type ScanSlot, type SwapLayer } from "../components/facelift/scanDrag";
import TabsBarFacelift from "../components/facelift/TabsBarFacelift";
import Component3EModel from "../imports/3EModel-3004-1971";
import Component3EModelLower from "../imports/3EModel-3010-27";
import UpperModel from "../imports/UpperModel";
import LowerModel from "../imports/LowerModel";
import BiteModel from "../imports/BiteModel";
import Group562921 from "../imports/Group562921";
import Rectangle22322 from "../imports/Rectangle22322";
import Header from "../components/Header";
import { ChromeTabs } from "../components/ChromeTabs";
import { ToolbarScan, type ToolbarMenuOption } from "../components/ToolbarScan";
import UiJawUpper from "../imports/UiJawUpper";
import UiJawLower from "../imports/UiJawLower";
import UiJawBoth from "../imports/UiJawBoth";
import { BiteToolbarContainer } from "../components/BiteToolbarContainer";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import Component3DModelMary from "../imports/3DModelMary";
import MoveToPretreatmentModal from "../components/MoveToPretreatmentModal";
import PrepEditPanel from "../imports/Frame1618872979";
import { useState, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useUndoHistory } from "../hooks/useUndoHistory";
import UndoFilmstripChip from "../components/UndoFilmstripChip";
import UndoBorderlessChip from "../components/UndoBorderlessChip";
import UndoCompactBar from "../components/UndoCompactBar";
import UndoLabeledList from "../components/UndoLabeledList";
import UndoPill from "../components/UndoPill";
import UndoIconsOnly from "../components/UndoIconsOnly";
import UndoStacked from "../components/UndoStacked";
import UndoHorizontalStacked from "../components/UndoHorizontalStacked";
import UndoLabeledChip from "../components/UndoLabeledChip";
import UndoToolScanner from "../components/UndoToolScanner";
import ScanGuidanceViewer, { type CoverageApi, type CoverageStore } from "../components/scan-guidance/ScanGuidanceViewer";
import { PrepQC } from "../components/prep-qc/PrepQC";
import JawPlyViewer from "../components/jaw-viewer/JawPlyViewer";
import { UndoToast, useUndoToast, BiteNavigationBanner, useBiteToast } from "../components/UndoToast";
// BiteUnderTabToast is rendered inside ChromeTabs via props
import imgEmergenceProfile from "figma:asset/59c5249493a5cf8767547ab4edc771958cf79908.png";
import imgScanWand from "figma:asset/6aa095904da22b160466272b62feb75140332534.png";
import implantUpperArchScan from "figma:asset/0739b756c08b73712f33f02a9c7bb00b11f87b89.png";
import implantLowerArchScan from "figma:asset/64cb500b2db813f97ee598c6ffdd80d6f5d5a1d5.png";
import implantTreatmentLowerScan from "figma:asset/646c1588e84153ab0f3a58f0c955f83f7d95b3b0.png";
import implantAdditionalLowerScan from "figma:asset/53d8f75306714da38cdb9f7814d0f84af89ca544.png";
import crownPreTreatmentUpperScan from "figma:asset/1a5bcf3da0e5c9324eb0e6ccf78bc69843e5e88e.png";
import crownPreTreatmentLowerScan from "figma:asset/febe43c81aeab5ab275db2c6ae589381ee1f8f33.png";
import crownTreatmentLowerScan from "figma:asset/24c58f3ce671456a5911284503eff6df6b81e11e.png";
import { MODEL_SETS, setModelSet, useModelSet, type ModelSetId } from "../components/scan-guidance/jawModelSets";
const crownUpperArchScan = "https://images.unsplash.com/photo-1650739353152-5488298a9d38?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBjcm93biUyMHVwcGVyJTIwdGVldGglMjBzY2FufGVufDF8fHx8MTc3MDczMjIwMnww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";
const crownLowerArchScan = "https://images.unsplash.com/photo-1687810953487-7b92e3f7df85?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBjcm93biUyMGxvd2VyJTIwdGVldGglMjBzY2FufGVufDF8fHx8MTc3MDczMjIwMnww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";

// Light green canvas while a pre-treatment layer is active
const PRE_TREATMENT_BG = '#C5EAD0';

function solidColor(bg: string): string {
  if (bg.startsWith('linear-gradient') || bg.startsWith('radial-gradient')) {
    const m = bg.match(/#[0-9a-fA-F]{6}/);
    return m ? m[0] : '#E0EDF4';
  }
  return bg;
}

interface Patient {
  id: string;
  name: string;
  dateOfBirth: string;
  gender: string;
  chartNumber: string;
}

interface ScanPageMultiLayerProps {
  patient: Patient | null;
  onBack: () => void;
  onHome: () => void;
  onNavigateToMultiLayer?: () => void;
  onNavigateToView?: () => void;
  onNavigateToRx?: () => void;
  onNavigateToSummary?: () => void;
  scanType?: string;
  onScannedLayersChange?: (layers: Array<{
    id: string;
    label: string;
    type: "treatment" | "bite" | "pre-treatment" | "additional";
    scannedJaws: {
      upper: boolean;
      lower: boolean;
      bite: boolean;
    };
  }>) => void;
  onWorkflowChange?: (workflow: string) => void;
  onBiteOptionsChange?: (biteOptions: string[]) => void;
  toothTreatments?: { [tooth: string]: string };
  preTreatmentEnabled?: boolean;
  /** When true, shows the interactive 3D scan guidance (Full Ghost + Arrow) in the center instead of flat images */
  enableScanGuidance?: boolean;
  /** Custom canvas background color (default: #E0EDF4) */
  canvasBg?: string;
  /** Callback when canvas background changes from settings */
  onCanvasBgChange?: (color: string) => void;
  /** When true, hides the Lumina Wand and workflow selector (entered from canvas theme page) */
  isCanvasThemeMode?: boolean;
  /** Whether Scan Assist is enabled (triggers 3D guidance after 3s of inactivity) */
  scanAssistEnabled?: boolean;
  /** Callback when Scan Assist enabled state changes (from floating control or toolbar) */
  onScanAssistEnabledChange?: (v: boolean) => void;
  /** UI variant: 'legacy' (default) or 'facelift' */
  uiVariant?: 'legacy' | 'facelift';
  /** Toggle between legacy and facelift UI */
  onToggleUiVariant?: () => void;
}

export default function ScanPageMultiLayer({ patient, onBack, onHome, onNavigateToMultiLayer, onNavigateToView, onNavigateToRx, onNavigateToSummary, scanType, onScannedLayersChange, onWorkflowChange, onBiteOptionsChange, toothTreatments, preTreatmentEnabled, enableScanGuidance, canvasBg = '#E0EDF4', onCanvasBgChange, isCanvasThemeMode = false, scanAssistEnabled = true, onScanAssistEnabledChange, uiVariant = 'legacy', onToggleUiVariant }: ScanPageMultiLayerProps) {
  type WorkflowType = "fixed-restorative" | "implant-based" | "dentures" | "crown";
  const [workflow, setWorkflow] = useState<WorkflowType>(() => {
    // First, check toothTreatments to determine workflow based on assigned treatments
    if (toothTreatments && Object.keys(toothTreatments).length > 0) {
      const treatments = Object.values(toothTreatments);
      
      // Count treatment types to determine primary workflow
      const crownCount = treatments.filter(t => t === "Crown").length;
      const implantCount = treatments.filter(t => t === "Implant based").length;
      
      // If only Crown treatments exist, use crown workflow
      if (crownCount > 0 && implantCount === 0) return "crown";
      
      // If only Implant treatments exist, use implant-based workflow
      if (implantCount > 0 && crownCount === 0) return "implant-based";
      
      // If both exist, prioritize based on majority
      if (crownCount > 0 && implantCount > 0) {
        return crownCount >= implantCount ? "crown" : "implant-based";
      }
    }
    // Fallback: set initial workflow based on scanType
    if (scanType === 'implantPlanning') return "implant-based";
    if (scanType === 'dentures') return "dentures";
    return "crown";
  });
  const [biteOptionsVisible, setBiteOptionsVisible] = useState(false);
  const [hasStudyModelAdditionalBite, setHasStudyModelAdditionalBite] = useState(false);
  
  // Chrome Tabs State
  const [tabs, setTabs] = useState([
    { id: "treatment-scan", label: "Treatment scan", type: "treatment" as const }
  ]);
  const [activeTabId, setActiveTabId] = useState("treatment-scan");
  const [selectedBiteOptions, setSelectedBiteOptions] = useState<string[]>([]);
  const [activeBiteOptions, setActiveBiteOptions] = useState<string[]>([]);
  
  // Scanning animation state
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scannedTabs, setScannedTabs] = useState<Set<string>>(new Set());

  // Whether the facelift toolbar's "Guide scan" hidden tool is active
  const [isFaceliftGuideScanActive, setIsFaceliftGuideScanActive] = useState(false);
  // Auto-activates after 3s of hovering over the model canvas
  const [isHoverGuideScanActive, setIsHoverGuideScanActive] = useState(false);
  const guideScanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guideScanActive = isHoverGuideScanActive;

  // Scan guidance viewer reset counter, active mode and lock state
  const [guidanceResetCounter, setGuidanceResetCounter] = useState(0);
  const [guidanceFillCounter, setGuidanceFillCounter] = useState(0);
  const [lockModel, setLockModel] = useState(true);
  const [feedbackActive, setFeedbackActive] = useState(false);
  const [showArrows, setShowArrows] = useState(true);
  const [ghostMain, setGhostMain] = useState(false);
  const [syncMain, setSyncMain] = useState(false);
  const [hideMain, setHideMain] = useState(false);
  const [hideWandAnim, setHideWandAnim] = useState(false);
  const [hideModel, setHideModel] = useState(false);

  // Controls panel drag + collapse state
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [panelPos, setPanelPos] = useState<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Initialise panel position (bottom-left) after first render
  useLayoutEffect(() => {
    if (panelPos === null) {
      setPanelPos({ x: 16, y: window.innerHeight - 80 });
    }
  }, [panelPos]);

  const onPanelDragStart = useCallback((e: React.MouseEvent) => {
    if (!panelRef.current) return;
    e.preventDefault();
    const rect = panelRef.current.getBoundingClientRect();
    dragState.current = { startX: e.clientX, startY: e.clientY, origX: rect.left, origY: rect.top };
    const onMove = (mv: MouseEvent) => {
      if (!dragState.current) return;
      const dx = mv.clientX - dragState.current.startX;
      const dy = mv.clientY - dragState.current.startY;
      setPanelPos({ x: dragState.current.origX + dx, y: dragState.current.origY + dy });
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);
  const [guidanceMode, setGuidanceMode] = useState<
    'fagwand-tilt3d' | 'fagwand-spin3d' | 'fagwand-nod3d' | 'fagwand-sweep3d' | 'fagwand-rock3d' | 'fagwand-tumble3d' | 'fagwand-wobble3d' | 'fagwand-tiltnod3d' | 'smart-nav'
  >('fagwand-tilt3d');
  
  // Jaw scanning state - track which jaw is being viewed/scanned
  const [currentJaw, setCurrentJaw] = useState<'upper' | 'lower' | 'bite' | null>(null);

  // Per-tab jaw scanned states: tracks which jaws have been scanned for each tab
  const [tabJawStates, setTabJawStates] = useState<Record<string, { upper: boolean; lower: boolean; bite: boolean }>>({});
  
  // Track which layer contains the reference bite (first bite scanned becomes the reference)
  const [referenceBiteLayerId, setReferenceBiteLayerId] = useState<string | null>(null);
  
  // Banner for bite layer navigation
  const biteLayerToast = useBiteToast();
  // Swap concepts 5 and 7: the one bite, and the layers it takes its upper and lower from
  const [biteSources, setBiteSources] = useState<BiteSources | null>(null);
  const biteSourcesToast = useUndoToast();

  // Notification style: "top" = centered banner at top of canvas, "under-tab" = toast below the reference bite tab, "bottom" = centered banner at bottom of canvas
  const [biteNotifStyle, setBiteNotifStyle] = useState<"top" | "under-tab" | "bottom">("top");
  
  // Helper to get jaw state for a tab
  const getTabJawState = (tabId: string) => tabJawStates[tabId] || { upper: false, lower: false, bite: false };
  
  // Helper to set a specific jaw as scanned for a tab
  const setTabJawScanned = (tabId: string, jaw: 'upper' | 'lower' | 'bite') => {
    setTabJawStates(prev => ({
      ...prev,
      [tabId]: {
        ...(prev[tabId] || { upper: false, lower: false, bite: false }),
        [jaw]: true
      }
    }));
  };
  
  // Helper to check if any jaw has been scanned for a tab
  const hasAnyJawScanned = (tabId: string) => {
    const state = getTabJawState(tabId);
    return state.upper || state.lower || state.bite;
  };

  // Scan coverage of every layer + jaw, so a scan stays in the layer it was made in
  const layerCoverage = useRef<CoverageStore>({});
  const [coverageVersion, setCoverageVersion] = useState(0);
  const coverageKeyFor = (tabId: string, jaw: 'upper' | 'lower' | 'bite', biteOption?: string) =>
    jaw === 'bite' && biteOption ? `${tabId}:bite:${biteOption}` : `${tabId}:${jaw}`;
  // The additional bite on screen (facelift) — each additional bite is its own scan
  const activeAdditionalBite = uiVariant === 'facelift' && currentJaw === 'bite' ? activeBiteOptions[0] : undefined;
  const activeCoverageKey = coverageKeyFor(activeTabId, currentJaw || 'upper', activeAdditionalBite);

  // Demo control: the next arch scan captures the opposite arch (lower scanned while Upper is selected, and vice versa)
  const [demoWrongArch, setDemoWrongArch] = useState(false);
  // Anatomy on screen — the saved scan's own arch, or what the next scan will capture
  const selectedJaw = currentJaw || 'upper';
  const nextScanArch = demoWrongArch && uiVariant === 'facelift' && selectedJaw !== 'bite'
    ? (selectedJaw === 'upper' ? 'lower' : 'upper')
    : selectedJaw;
  const displayedArch = layerCoverage.current[activeCoverageKey]?.arch ?? nextScanArch;

  // Any scan data on a layer: scanned jaws, additional bites, or hand-painted coverage
  const layerHasScan = (tabId: string) =>
    hasAnyJawScanned(tabId) || Object.keys(layerCoverage.current).some(key => key.startsWith(`${tabId}:`));

  // Painting with the wand (S key) also counts as scan data on the layer
  const handleCoveragePainted = useCallback((key: string) => {
    const tabId = key.split(':')[0];
    setScannedTabs(prev => (prev.has(tabId) ? prev : new Set([...prev, tabId])));
    setTabs(prev => prev.map(tab => (tab.id === tabId && !(tab as { hasScanned?: boolean }).hasScanned ? { ...tab, hasScanned: true } : tab)));
  }, []);

  // Pre-treatment layers the user already answered the "move scan" question for
  const moveAskedRef = useRef<Set<string>>(new Set());

  // Move to pre-treatment modal state
  const [showMoveToPretreatmentModal, setShowMoveToPretreatmentModal] = useState(false);
  const [pendingPreTreatmentTabId, setPendingPreTreatmentTabId] = useState<string | null>(null);
  // Use a ref to ensure the pending ID is always available in handlers (avoids stale closure)
  const pendingPreTreatmentTabIdRef = useRef<string | null>(null);

  // Prep Edit panel state - controlled by ToolbarScan
  const [isPrepEditOpen, setIsPrepEditOpen] = useState(false);

  // Prep Copilot state - controlled by ToolbarScan
  const [isCopilotActive, setIsCopilotActive] = useState(false);
  // Toolbar collapsed state — passed to Copilot panel for positioning
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(true);

  // Track whether any toolbar tool is active (to hide workflow selector + rectangle)
  const [isAnyToolActive, setIsAnyToolActive] = useState(false);
  // Monochrome mode (stone view) - controlled by ToolbarScan
  const [isMonochrome, setIsMonochrome] = useState(false);

  const [showToothMarkers, setShowToothMarkers] = useState(false);
  // Toggle visibility of the bottom workflow selector (Crown / Implant based / Dentures / Multi bite) with the 'H' key
  const [hideWorkflowSelector, setHideWorkflowSelector] = useState(true); // dev panels start hidden — H shows them
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
      if (e.key.toLowerCase() === 't' && !e.repeat) {
        // Start a 600ms window: if 0–9 follows, switch toolbar option; otherwise toggle tooth markers
        tPendingRef.current = true;
        tTimerRef.current = setTimeout(() => {
          tPendingRef.current = false;
          setShowToothMarkers(v => !v);
        }, 600);
        return;
      }
      if (tPendingRef.current && e.key >= '0' && e.key <= '9') {
        if (tTimerRef.current) clearTimeout(tTimerRef.current);
        tPendingRef.current = false;
        setToolbarMenuOption(Number(e.key) as ToolbarMenuOption);
        // T, 1, 0 → T+10: T+1 shows straight away, a quick 0 after it moves on to 10
        if (e.key === '1') {
          tenPendingRef.current = true;
          setTimeout(() => { tenPendingRef.current = false; }, 600);
        }
        return;
      }
      if (tenPendingRef.current && e.key === '0') {
        tenPendingRef.current = false;
        setToolbarMenuOption(10);
        return;
      }
      if (tenPendingRef.current && e.key === '1') {
        tenPendingRef.current = false;
        setToolbarMenuOption(11);
        return;
      }
      if (tenPendingRef.current && e.key === '2') {
        tenPendingRef.current = false;
        setToolbarMenuOption(12);
        return;
      }
      if (tenPendingRef.current && e.key === '3') {
        tenPendingRef.current = false;
        setToolbarMenuOption(13);
        return;
      }
      if (tenPendingRef.current && e.key === '4') {
        tenPendingRef.current = false;
        setToolbarMenuOption(14);
        return;
      }
      if (tenPendingRef.current && e.key === '5') {
        tenPendingRef.current = false;
        setToolbarMenuOption(15);
        return;
      }
      if (e.key.toLowerCase() === 'a' && !e.repeat) {
        aPendingRef.current = true;
        aTimerRef.current = setTimeout(() => { aPendingRef.current = false; }, 600);
        return;
      }
      if (aPendingRef.current && (e.key === '1' || e.key === '2' || e.key === '3')) {
        if (aTimerRef.current) clearTimeout(aTimerRef.current);
        aPendingRef.current = false;
        setScanAssistOption(Number(e.key) as 1 | 2 | 3);
        return;
      }
      if (e.key.toLowerCase() === 'h' && !e.repeat) setHideWorkflowSelector(v => !v);
      if (e.key.toLowerCase() === 'j' && !e.repeat) setHideWandAnim(v => !v);
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, []);

  // ─── Scan Assist inactivity timer ───────────────────────────────────────────
  // Keep ref in sync with prop to avoid stale closures in timer callbacks
  useEffect(() => { scanAssistEnabledRef.current = scanAssistEnabled; }, [scanAssistEnabled]);

  useEffect(() => {
    return () => { if (guideScanTimerRef.current) clearTimeout(guideScanTimerRef.current); };
  }, []);

  // When guided scan toggle is turned OFF, cancel any pending timer and reset hover state
  useEffect(() => {
    if (!isFaceliftGuideScanActive) {
      if (guideScanTimerRef.current) clearTimeout(guideScanTimerRef.current);
      setIsHoverGuideScanActive(false);
    }
  }, [isFaceliftGuideScanActive]);

  const playScanAssistSound = useCallback(() => {
    try {
      const ctx = new AudioContext();
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.06, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    } catch { /* audio not available */ }
  }, []);

  const scheduleAssistTrigger = useCallback(() => {
    if (scanAssistTimerRef.current) clearTimeout(scanAssistTimerRef.current);
    if (!scanAssistEnabledRef.current) return;
    scanAssistTimerRef.current = setTimeout(() => {
      if (scanAssistEnabledRef.current) {
        setScanAssistActive(true);
        playScanAssistSound();
      }
    }, 1000);
  }, [playScanAssistSound]);

  const dismissAssist = useCallback(() => {
    setScanAssistActive(false);
    scheduleAssistTrigger();
  }, [scheduleAssistTrigger]);

  // Start timer on mount (skip in demo guidance mode and facelift mode)
  useEffect(() => {
    if (enableScanGuidance || uiVariant === 'facelift') return;
    scheduleAssistTrigger();
    return () => { if (scanAssistTimerRef.current) clearTimeout(scanAssistTimerRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset timer on any mouse movement
  useEffect(() => {
    if (enableScanGuidance || uiVariant === 'facelift') return;
    window.addEventListener('mousemove', dismissAssist);
    return () => window.removeEventListener('mousemove', dismissAssist);
  }, [dismissAssist, enableScanGuidance, uiVariant]);

  // Respond to scanAssistEnabled prop changes
  useEffect(() => {
    if (enableScanGuidance || uiVariant === 'facelift') return;
    if (!scanAssistEnabled) {
      if (scanAssistTimerRef.current) clearTimeout(scanAssistTimerRef.current);
      setScanAssistActive(false);
    } else {
      scheduleAssistTrigger();
    }
  }, [scanAssistEnabled, scheduleAssistTrigger, enableScanGuidance, uiVariant]);

  // In facelift mode, turn the guided-scan tool on when scanAssistEnabled turns on
  useEffect(() => {
    if (uiVariant !== 'facelift') return;
    if (scanAssistEnabled) {
      setIsFaceliftGuideScanActive(true);   // guidance itself starts after the wand rests for 3s, not immediately
    }
  }, [scanAssistEnabled, uiVariant]);

  // Undo panel open state (panels render here at bottom-left, ToolbarScan controls open/close)
  const [isUndoPanelOpen, setIsUndoPanelOpen] = useState(false);
  const [isSwapPanelOpen, setIsSwapPanelOpen] = useState(false);
  // Facelift Trim (tool 3): bottom-left Trim tool panel
  const [isScanTrimOpen, setIsScanTrimOpen] = useState(false);
  // Once the panel has been dragged away, the scan gets its full canvas back
  const [isSwapPanelMoved, setIsSwapPanelMoved] = useState(false);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const jawColumnRef = useRef<HTMLDivElement>(null);
  const scanToolbarRef = useRef<HTMLDivElement>(null);
  // Layer map panel: bottom left, or hanging under the toolbar
  const [swapPanelPos, setSwapPanelPos] = useState<'left-bottom' | 'under-toolbar'>('left-bottom');
  // Swap steps by undo label, with the position each scan came from
  const swapSteps = useRef(new Map<string, ScanSlot>());
  // Swap concepts under comparison: a popup, scans dragged straight in the layer tabs (no tool), a small panel,
  // the popup opened from a Swap button at the end of the layer tabs, the popup with a column per layer / per position,
  // or that popup with one bite and a choice of which layers the bite takes its upper and lower from
  type SwapConcept = 'map' | 'tabs' | 'panel' | 'edit' | 'layer-columns' | 'position-columns' | 'one-bite';
  const [swapConcept, setSwapConcept] = useState<SwapConcept>(() => {
    const saved = localStorage.getItem('swapConcept');
    return (['tabs', 'panel', 'edit', 'layer-columns', 'position-columns', 'one-bite'] as const).find(id => id === saved) ?? 'map';
  });
  useEffect(() => { localStorage.setItem('swapConcept', swapConcept); }, [swapConcept]);
  const hasDraggableTabs = swapConcept === 'tabs' && uiVariant === 'facelift';
  const hasEditInTabs = swapConcept === 'edit' && uiVariant === 'facelift';
  // Popup or panel on screen (with draggable tabs, Swap only changes the tab bar)
  const isSwapOverlayOpen = isSwapPanelOpen && uiVariant === 'facelift' && !hasDraggableTabs;
  const isSwapUnderToolbar = swapConcept === 'panel' && swapPanelPos === 'under-toolbar';
  // Rows the panel shows: one per layer, plus one for every three additional bites scanned on it
  const swapPanelLines = tabs.reduce((sum, tab) => {
    const extraBites = Object.keys(layerCoverage.current).filter(key => key.startsWith(`${tab.id}:bite:`)).length;
    return sum + Math.ceil((3 + extraBites) / 3);
  }, 0);
  // Layer map panel: the free height under the jaw column; too little of it moves the panel beside the column
  const [swapPanelFit, setSwapPanelFit] = useState({ maxHeight: 320, besideJaws: false, top: 0 });
  useLayoutEffect(() => {
    const area = canvasAreaRef.current;
    const column = jawColumnRef.current;
    if (!isSwapPanelOpen || swapConcept !== 'panel' || !area || !column) return;
    const measure = () => {
      if (swapPanelPos === 'under-toolbar') {
        const toolbarBottom = (scanToolbarRef.current?.getBoundingClientRect().bottom ?? 0) - area.getBoundingClientRect().top;
        setSwapPanelFit({ maxHeight: Math.max(200, Math.min(440, area.clientHeight - toolbarBottom - 8 - 16)), besideJaws: false, top: toolbarBottom + 8 });
        return;
      }
      const free = area.getBoundingClientRect().bottom - column.getBoundingClientRect().bottom - 16 - 12;
      const needed = SWAP_PANEL_CHROME + swapPanelLines * SWAP_PANEL_ROW - 6;
      setSwapPanelFit(free >= needed
        ? { maxHeight: free, besideJaws: false, top: 0 }
        : { maxHeight: Math.max(230, Math.round(area.clientHeight * 0.45)), besideJaws: true, top: 0 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(column);
    if (scanToolbarRef.current) observer.observe(scanToolbarRef.current);
    return () => observer.disconnect();
  }, [isSwapPanelOpen, swapConcept, swapPanelPos, swapPanelLines]);
  const undoPanelCloseRef = useRef<(() => void) | null>(null);
  const isRestoringRef = useRef(false);
  const tPendingRef = useRef(false);
  const tenPendingRef = useRef(false);
  const tTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aPendingRef = useRef(false);
  const aTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanAssistEnabledRef = useRef(scanAssistEnabled);
  const scanAssistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Visual reveal step for undo/redo 3D clipping effect (1-10, 10 = full model)
  const [revealStep, setRevealStep] = useState(10);
  // Keeps the accepted undo preview visible after the panel closes
  const [hasAppliedUndoState, setHasAppliedUndoState] = useState(false);

  // Undo history
  const undoHistory = useUndoHistory();
  const undoInitializedRef = useRef(false);
  useEffect(() => {
    if (undoInitializedRef.current) return;
    undoInitializedRef.current = true;
    undoHistory.push({ tabJawStates: {}, scannedTabs: [], activeTabId: "treatment-scan", tabs, currentJaw: null }, "Initial state");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Coverage snapshot stacks for undo/redo — parallel to undoHistory
  const viewerCoverageApi = useRef<CoverageApi | null>(null);
  // Each entry is the coverage of all layers at that history step
  const coverageStack = useRef<CoverageStore[]>([{}]);
  const coverageRedoStack = useRef<CoverageStore[]>([]);
  const pushCoverage = () => {
    coverageStack.current.push({ ...layerCoverage.current });
    coverageRedoStack.current = [];
  };
  const applyCoverage = (store: CoverageStore) => {
    layerCoverage.current = { ...store };
    setCoverageVersion(v => v + 1);
  };
  // Guards one-shot facelift demo initialization
  const demoInitializedRef = useRef(false);
  // Stable ref to current tabs so the demo callback can read them without stale closure
  const tabsRef = useRef(tabs);
  useEffect(() => { tabsRef.current = tabs; }, [tabs]);

  // Called by ScanGuidanceViewer once the jaw model loads and coverage API is ready.
  // In facelift mode: pre-populates 5 spatial segments so the user can undo/redo
  // without scanning anything first.
  const initFaceliftUndoDemo = useCallback(() => {
    if (uiVariant !== 'facelift') return;
    if (demoInitializedRef.current) return;
    // The demo scan is the treatment layer's upper jaw — never seed it from another
    // jaw's geometry, or over something already scanned
    if (displayedArch !== 'upper' || (currentJaw ?? 'upper') !== 'upper' || scannedTabs.size > 0) return;
    const treatmentTab = tabsRef.current.find(tab => tab.type === 'treatment');
    if (!treatmentTab) return;
    const api = viewerCoverageApi.current;
    if (!api?.generateSegmentSnapshot) return;

    // Guard against firing before the PLY geometry has real vertices
    const testSnap = api.generateSegmentSnapshot(0.5);
    if (!testSnap || testSnap.length === 0) return;

    demoInitializedRef.current = true;

    const STEPS = 5;
    const demoKey = `${treatmentTab.id}:upper`;
    const steps: CoverageStore[] = [{}];
    for (let step = 1; step <= STEPS; step++) {
      const snap = api.generateSegmentSnapshot(step / STEPS);
      if (snap) steps.push({ [demoKey]: { arch: 'upper', coverage: snap } });
    }

    // Replace coverage stacks with pre-built segment snapshots
    coverageStack.current = steps;
    coverageRedoStack.current = [];

    // Show full model immediately, as a real scan of the treatment layer
    const demoJawStates = { [treatmentTab.id]: { upper: true, lower: false, bite: false } };
    applyCoverage({ [demoKey]: { arch: 'upper', coverage: 'full' } });
    setTabJawStates(demoJawStates);
    setScannedTabs(new Set([treatmentTab.id]));

    // Push 5 history entries — one per segment — so each undo removes a chunk
    const currentTabs = tabsRef.current;
    const labels = ["Scanned segment 1", "Scanned segment 2", "Scanned segment 3", "Scanned segment 4", "Scanned segment 5"];
    for (let i = 0; i < STEPS; i++) {
      undoHistory.push(
        { tabJawStates: demoJawStates, scannedTabs: [treatmentTab.id], activeTabId: treatmentTab.id, tabs: currentTabs, currentJaw: 'upper' },
        labels[i]
      );
    }
  }, [uiVariant, undoHistory, currentJaw, displayedArch, scannedTabs]);

  // Which undo UI variant: 1=ActionBar, 2=Timeline, 3=DirectToast, 4=List, 5=Filmstrip, 6=3DFilm
  const [undoVariant, setUndoVariant] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9>(1);
  // Undo panel position: 'left-bottom', 'center-bottom', 'under-toolbar'
  type UndoPosition = 'left-bottom' | 'center-bottom' | 'under-toolbar';
  const [undoPosition, setUndoPosition] = useState<UndoPosition>('left-bottom');
  // Undo tool explainer: the full card opens by itself the first UNDO_TIP_AUTO_SHOWS times the panel opens;
  // after that it only appears from the info button, as a tooltip
  const UNDO_TIP_AUTO_SHOWS = 5;
  const undoTipShowsRef = useRef(0);
  const [undoTipShows, setUndoTipShows] = useState(0);
  const [undoTipMode, setUndoTipMode] = useState<'coach' | 'tooltip' | null>(null);
  useEffect(() => {
    if (!isUndoPanelOpen) { setUndoTipMode(null); return; }
    if (undoTipShowsRef.current < UNDO_TIP_AUTO_SHOWS) {
      undoTipShowsRef.current += 1;
      setUndoTipShows(undoTipShowsRef.current);
      setUndoTipMode('coach');
    } else setUndoTipMode(null);
  }, [isUndoPanelOpen]);
  const dismissUndoTip = useCallback(() => setUndoTipMode(null), []);
  const [undoInfoPanelMode, setUndoInfoPanelMode] = useState<null | 'video' | 'instruction'>(null);
  const [undoFlash, setUndoFlash] = useState<{ jaw: 'upper' | 'lower' | 'bite'; type: 'undo' | 'redo' | 'accept' } | null>(null);
  const [undoFlashKey, setUndoFlashKey] = useState(0);
  const undoFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setUndoTipStage = (stage: 'auto' | 'tooltip' | 'video' | 'instruction') => {
    if (stage === 'video' || stage === 'instruction') {
      setUndoInfoPanelMode(stage);
      return;
    }
    setUndoInfoPanelMode(null);
    undoTipShowsRef.current = stage === 'auto' ? 0 : UNDO_TIP_AUTO_SHOWS;
    setUndoTipShows(undoTipShowsRef.current);
    setUndoTipMode(null);
  };
  // Toolbar menu option — T+0 … T+9, switched with t+<number>; see OPTION_BEHAVIOR in ToolbarScan
  const [toolbarMenuOption, setToolbarMenuOption] = useState<ToolbarMenuOption>(11);
  const modelSet = useModelSet(); // 3D models of the upper / lower / bite (T+ panel → 3D model)
  // Scan-guidance demo (T+ panel → Demo): plays the video's story live on the current jaw
  const [scanDemoId, setScanDemoId] = useState(0);
  const playScanDemo = () => {
    setGuidanceResetCounter(c => c + 1);   // start from an empty scan
    setHideWorkflowSelector(true);         // the panel would cover the arch — H brings it back
    setScanDemoId(Date.now());
  };
  const [toolbarLabelFontSize, setToolbarLabelFontSize] = useState<12 | 14 | 16 | 18>(14);
  const [toolbarLanguage, setToolbarLanguage] = useState<'en' | 'fr' | 'de'>('en');
  // The dropdown options (T+6, T+7) show the scanner-style Undo panel instead of the switchable variants
  const usesScannerUndoPanel = toolbarMenuOption === 6 || toolbarMenuOption === 7 || toolbarMenuOption === 11 || toolbarMenuOption === 15;
  // Scan Assist option: 1=settings only, 2=floating control, 3=toolbar button (switch with a+1/2/3)
  const [scanAssistOption, setScanAssistOption] = useState<1 | 2 | 3>(1);
  // Whether scan assist guidance is currently visible (triggered by inactivity timer)
  const [scanAssistActive, setScanAssistActive] = useState(false);
  // Switcher panel visibility (toggle with 'E' key)
  const [isSwitcherVisible, setIsSwitcherVisible] = useState(true);
  // Draggable switcher position
  const [switcherDragPos, setSwitcherDragPos] = useState<{ x: number; y: number } | null>(null);
  const switcherDragRef = useRef<{ startX: number; startY: number; startPosX: number; startPosY: number } | null>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  // Define tab configurations for each workflow
  const workflowTabConfigs: Record<WorkflowType, Array<{ id: string; label: string; type: "treatment" | "bite" | "pre-treatment" | "additional" }>> = {
    "fixed-restorative": [
      { id: "treatment-scan", label: "Treatment scan", type: "treatment" }
    ],
    "implant-based": [
      { id: "treatment-scan", label: "Treatment scan", type: "treatment" }
    ],
    "dentures": [
      { id: "soft-tissue", label: "Soft tissue", type: "treatment" }
    ],
    "crown": [
      { id: "crown-treatment-scan", label: "Treatment scan", type: "treatment" }
    ]
  };

  // Update tabs when workflow changes
  useEffect(() => {
    const newTabs = workflowTabConfigs[workflow];
    setTabs(newTabs);
    setActiveTabId(newTabs[0].id);
    // Reset bite options when changing workflow
    setSelectedBiteOptions([]);
    setActiveBiteOptions([]);
    setHasStudyModelAdditionalBite(false);
    // Reset scanned tabs when workflow changes
    setScannedTabs(new Set());
    // Reset jaw scanning state
    setCurrentJaw(null);
    setTabJawStates({});
    layerCoverage.current = {};
    coverageStack.current = [{}];
    coverageRedoStack.current = [];
    moveAskedRef.current = new Set();
    setReferenceBiteLayerId(null);
    setGuidanceResetCounter(c => c + 1);
    setHasAppliedUndoState(false);
    undoHistory.reset();
  }, [workflow]);

  // 'E' key toggles the undo switcher visibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E') {
        if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
        setIsSwitcherVisible(v => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Sync auto-detected workflow back to parent (e.g. when detected from toothTreatments on mount)
  useEffect(() => {
    const workflowToScanType: Record<WorkflowType, string> = {
      "crown": "crown",
      "implant-based": "implantPlanning",
      "dentures": "dentures",
      "fixed-restorative": "fixed-restorative",
    };
    onWorkflowChange?.(workflowToScanType[workflow]);
  }, [workflow, onWorkflowChange]);

  // Auto-add pre-treatment tab when preTreatmentEnabled was toggled on in the Rx phase
  const hasAutoAddedPreTreatment = useRef(false);
  useEffect(() => {
    if (preTreatmentEnabled && !hasAutoAddedPreTreatment.current) {
      // Check if a pre-treatment tab already exists
      const alreadyHasPreTreatment = tabs.some(tab => tab.type === 'pre-treatment');
      if (!alreadyHasPreTreatment) {
        const pretreatmentId = `pre-treatment-auto-${Date.now()}`;
        const newTab = {
          id: pretreatmentId,
          label: "Pre-treatment",
          type: "pre-treatment" as const
        };
        setTabs(prevTabs => [newTab, ...prevTabs]);
        setActiveTabId(pretreatmentId);
        setCurrentJaw('upper');
        hasAutoAddedPreTreatment.current = true;
      }
    }
  }, [preTreatmentEnabled]);

  // The initial treatment layer, if it holds a scan that can move to pre-treatment
  const findScannedTreatmentTab = () =>
    workflow === "dentures" || (workflow === "fixed-restorative" && uiVariant !== 'facelift')
      ? undefined
      : tabs.find(tab =>
          tab.type === "treatment" &&
          (tab.id === "crown-treatment-scan" || tab.id === "treatment-scan") &&
          layerHasScan(tab.id)
        );

  const handleAddTab = (scanType: "Pre-treatment" | "Additional scan" | "Reference scan" | "Denture copy" | "Emergence profile" | "Treatment scan") => {
    // Adding pre-treatment after the treatment scan was already scanned: offer to move the scan
    if (scanType === "Pre-treatment" && findScannedTreatmentTab()) {
      const newId = `pre-treatment-${Date.now()}`;
      setPendingPreTreatmentTabId(newId);
      pendingPreTreatmentTabIdRef.current = newId;
      setShowMoveToPretreatmentModal(true);
      return;
    }
    
    const newId = `${scanType.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    
    // Determine the type based on scan type
    let tabType: "treatment" | "bite" | "pre-treatment" | "additional";
    if (scanType === "Pre-treatment") {
      tabType = "pre-treatment";
    } else if (scanType === "Treatment scan") {
      tabType = "treatment";
    } else if (scanType === "Reference scan" || scanType === "Denture copy" || scanType === "Emergence profile") {
      tabType = "treatment";
    } else {
      tabType = "additional";
    }
    
    // Set the label - auto-number additional scans
    let label: string;
    if (scanType === "Additional scan" && workflow === "implant-based") {
      label = "Emergence profile";
    } else if (scanType === "Additional scan") {
      const existingAdditionalCount = tabs.filter(t => t.type === "additional").length;
      label = existingAdditionalCount >= 1 ? `Additional scan (${existingAdditionalCount})` : "Additional scan";
    } else {
      label = scanType;
    }
    
    const newTab = {
      id: newId,
      label: label,
      type: tabType
    };
    
    let newTabs: typeof tabs;
    // Pre-treatment and Reference scan always go first
    if (scanType === "Pre-treatment" || scanType === "Reference scan") {
      newTabs = [newTab, ...tabs];
    } 
    // Treatment scan goes after Pre-treatment but before Emergence profile
    else if (scanType === "Treatment scan") {
      const preTreatmentIndex = tabs.findIndex(tab => tab.type === "pre-treatment");
      if (preTreatmentIndex !== -1) {
        // Insert right after pre-treatment
        newTabs = [...tabs];
        newTabs.splice(preTreatmentIndex + 1, 0, newTab);
      } else {
        // If no pre-treatment, add at the beginning
        newTabs = [newTab, ...tabs];
      }
    }
    // Emergence profile goes between Treatment scan and Additional scans
    else if (scanType === "Emergence profile") {
      // Find the index of the first treatment scan (usually the original "Treatment scan")
      const firstTreatmentIndex = tabs.findIndex(tab => 
        tab.type === "treatment" && (tab.id === "treatment-scan" || tab.id === "soft-tissue" || tab.label === "Treatment scan")
      );
      
      if (firstTreatmentIndex !== -1) {
        // Insert after the treatment scan
        newTabs = [...tabs];
        newTabs.splice(firstTreatmentIndex + 1, 0, newTab);
      } else {
        // If no treatment scan found, add at the end
        newTabs = [...tabs, newTab];
      }
    } 
    // Additional scans go at the end
    else {
      newTabs = [...tabs, newTab];
    }
    
    setTabs(newTabs);
    
    pushCoverage();
    undoHistory.push(
      { tabJawStates, scannedTabs: [...scannedTabs], activeTabId: newId, tabs: newTabs, currentJaw },
      `Added "${label}" tab`
    );

    // A new layer starts on its own jaws, not on an additional bite
    if (uiVariant === 'facelift') setActiveBiteOptions([]);

    // Auto-select the new tab
    setActiveTabId(newId);

    // Reset jaw scanning state for pre-treatment tabs
    if (scanType === "Pre-treatment") {
      setCurrentJaw(null);
    }
  };

  const handleBiteOptionClick = (option: string) => {
    // Facelift: bites are scanned on the layer the user is on
    if (uiVariant === 'facelift') {
      setCurrentJaw('bite');
      setIsScanning(false);
      setScanProgress(0);
      setActiveBiteOptions(prev => (prev.includes(option) ? [] : [option]));
      return;
    }

    // Check if we already have a reference bite layer (first layer where bite was scanned)
    if (referenceBiteLayerId && referenceBiteLayerId !== activeTabId) {
      // Find the reference layer that contains the bite
      const referenceTab = tabs.find(tab => tab.id === referenceBiteLayerId);
      
      if (referenceTab) {
        // Verify the reference tab actually has a bite scan
        const referenceBiteState = getTabJawState(referenceBiteLayerId);
        
        if (referenceBiteState.bite) {
          // Switch to the reference bite layer
          setActiveTabId(referenceBiteLayerId);
          setCurrentJaw('bite');
          setActiveBiteOptions([option]);
          
          biteLayerToast.show(
            `Bite Already Scanned`,
            `Bite was already captured on ${referenceTab.label} layer.`
          );
          
          return;
        } else {
          // Reference layer lost its bite scan - reset reference
          setReferenceBiteLayerId(null);
        }
      } else {
        // Reference tab no longer exists - reset reference
        setReferenceBiteLayerId(null);
      }
    }
    
    // Normal bite selection behavior
    setCurrentJaw('bite');
    setIsScanning(false);
    setScanProgress(0);
    
    setActiveBiteOptions(prev => 
      prev.includes(option) 
        ? [] // Deselect if clicking the currently active one
        : [option] // Select only this one (radio button behavior)
    );
    
    // When a bite is clicked in the toolbar, switch to pre-treatment tab
    const preTreatmentTab = tabs.find(tab => tab.type === 'pre-treatment');
    if (preTreatmentTab) {
      setActiveTabId(preTreatmentTab.id);
    }
  };

  // Toggle bite selection and auto-switch to pre-treatment tab
  const handleBiteToggle = (bite: string) => {
    // Toggle the bite in selectedBiteOptions
    setSelectedBiteOptions(prev => {
      if (prev.includes(bite)) {
        return prev.filter(b => b !== bite);
      } else {
        return [...prev, bite];
      }
    });
    
    // Auto-switch to pre-treatment tab
    const preTreatmentTab = tabs.find(tab => tab.type === 'pre-treatment');
    if (preTreatmentTab) {
      setActiveTabId(preTreatmentTab.id);
    }
  };

  // Convert bite option key to display name
  const getBiteDisplayName = (biteKey: string) => {
    const biteNameMap: Record<string, string> = {
      'Centric': 'Centric',
      'centric': 'Centric',
      'Left lateral': 'Left lateral',
      'left-lateral': 'Left lateral',
      'Right lateral': 'Right lateral',
      'right-lateral': 'Right lateral',
      'Additional centric': 'Additional centric',
      'additional-centric': 'Additional centric',
      'Protrusive': 'Protrusive',
      'protrusive': 'Protrusive',
      'Retrusive': 'Retrusive',
      'retrusive': 'Retrusive',
    };
    return biteNameMap[biteKey] || biteKey;
  };
  
  // Set default jaw view when a tab becomes active (NO auto-scanning)
  // Scanning only starts when user clicks on an arch
  useEffect(() => {
    const activeTab = tabs.find(tab => tab.id === activeTabId);
    if (!activeTab || activeTab.type === 'bite') return;
    
    // Don't change jaw view if this tab already has any jaw scanned - preserve user's last view
    if (layerHasScan(activeTabId)) return;
    
    // Just set the default view jaw - NO scanning
    if (activeTab.type === 'additional' || activeTab.label === 'Emergence profile') {
      setCurrentJaw(workflow === 'implant-based' ? 'lower' : 'upper');
    } else {
      // Default to upper jaw view for treatment, pre-treatment, etc.
      setCurrentJaw('upper');
    }
    // Stop any ongoing scanning when switching tabs
    setIsScanning(false);
    setScanProgress(0);
  }, [activeTabId, tabs, workflow]);
  
  // Universal jaw click handler - NOW ONLY FOR VIEWING, NOT SCANNING
  const handleJawClick = (jaw: 'upper' | 'lower' | 'bite') => {
    // Facelift: every layer keeps its own upper, lower and bite
    if (uiVariant === 'facelift') {
      setActiveBiteOptions([]);
      setIsScanning(false);
      setScanProgress(0);
      setCurrentJaw(jaw);
      return;
    }

    // Bite: if a reference bite layer exists on a different tab, redirect there and show toast
    if (jaw === 'bite' && referenceBiteLayerId && referenceBiteLayerId !== activeTabId) {
      const referenceTab = tabs.find(tab => tab.id === referenceBiteLayerId);
      const referenceBiteState = getTabJawState(referenceBiteLayerId);
      if (referenceTab && referenceBiteState.bite) {
        setActiveTabId(referenceBiteLayerId);
        setCurrentJaw('bite');
        biteLayerToast.show(
          `Bite Already Scanned`,
          `Bite was already captured on ${referenceTab.label} layer.`
        );
        return;
      } else {
        // Reference layer lost its bite — reset
        setReferenceBiteLayerId(null);
      }
    }
    setCurrentJaw(jaw);
  };
  
  // Facelift: whether what is on screen (layer + jaw, or additional bite) is already scanned
  const isActiveJawScanned = activeAdditionalBite
    ? !!layerCoverage.current[activeCoverageKey]
    : !!currentJaw && getTabJawState(activeTabId)[currentJaw];

  // Handler for the wand button - initiates scanning for current jaw
  const handleWandScan = () => {
    if (!currentJaw) return; // Need a jaw selected first
    if (isScanning) return; // Already scanning
    
    const activeTab = tabs.find(tab => tab.id === activeTabId);
    if (!activeTab) return;
    
    if (uiVariant === 'facelift') {
      if (isActiveJawScanned) return;
      setHasAppliedUndoState(false);
      setIsScanning(true);
      setScanProgress(0);
      return;
    }

    const jawState = getTabJawState(activeTabId);
    const isLeftLateralActive = activeBiteOptions.includes('Left lateral');
    
    // For bite/both view: scan directly like upper/lower
    if (currentJaw === 'bite') {
      // Use reference layer's bite state so we don't re-scan a bite already captured on another tab
      const biteAlreadyScanned = referenceBiteLayerId
        ? getTabJawState(referenceBiteLayerId).bite
        : jawState.bite;
      if (!biteAlreadyScanned) {
        setHasAppliedUndoState(false);
        setIsScanning(true);
        setScanProgress(0);
      }
      return;
    }
    
    // For upper/lower jaw
    // Left lateral allows re-scanning
    if (isLeftLateralActive && activeTab.type === 'pre-treatment') {
      setHasAppliedUndoState(false);
      setIsScanning(true);
      setScanProgress(0);
      return;
    }
    
    // Start scanning if this jaw hasn't been scanned yet for this tab
    if (!jawState[currentJaw]) {
      setHasAppliedUndoState(false);
      setIsScanning(true);
      setScanProgress(0);
    }
  };
  
  const handleUpperJawClick = () => handleJawClick('upper');
  const handleLowerJawClick = () => handleJawClick('lower');
  const handleBiteClick = () => handleJawClick('bite');

  // Guidance starts once the wand has stayed in one place for 3 seconds; moving it (more than a few px) stops guidance
  // and restarts the wait. With the guided-scan toggle off nothing ever starts.
  const GUIDE_HOVER_MS = 3000;
  const lastModelPointerRef = useRef<{ x: number; y: number } | null>(null);
  const handleModelMouseMove = useCallback((e?: React.MouseEvent) => {
    if (e) {
      const last = lastModelPointerRef.current;
      if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6) return; // hand jitter, still the same place
      lastModelPointerRef.current = { x: e.clientX, y: e.clientY };
    }
    setIsHoverGuideScanActive(false);
    if (guideScanTimerRef.current) clearTimeout(guideScanTimerRef.current);
    if (!isFaceliftGuideScanActive) return;
    guideScanTimerRef.current = setTimeout(() => setIsHoverGuideScanActive(true), GUIDE_HOVER_MS);
  }, [isFaceliftGuideScanActive]);

  const handleModelHoverStart = useCallback(() => {
    if (guideScanTimerRef.current) clearTimeout(guideScanTimerRef.current);
    if (!isFaceliftGuideScanActive) return;
    guideScanTimerRef.current = setTimeout(() => setIsHoverGuideScanActive(true), GUIDE_HOVER_MS);
  }, [isFaceliftGuideScanActive]);

  const handleModelHoverEnd = useCallback(() => {
    if (guideScanTimerRef.current) { clearTimeout(guideScanTimerRef.current); guideScanTimerRef.current = null; }
    setIsHoverGuideScanActive(false);
  }, []);
  
  // Animate scan progress — pure timer, no side effects in updater
  useEffect(() => {
    if (!isScanning) return;
    const duration = 2000;
    const intervalMs = 50;
    const increment = 100 / (duration / intervalMs);

    const timer = setInterval(() => {
      setScanProgress(prev => {
        const next = prev + increment;
        if (next >= 100) {
          clearInterval(timer);
          return 100;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isScanning, activeTabId, currentJaw]);

  // Handle scan completion — fires once when progress hits 100 while scanning
  useEffect(() => {
    if (scanProgress < 100 || !isScanning) return;

    setIsScanning(false);

    if (currentJaw && (currentJaw === 'upper' || currentJaw === 'lower' || currentJaw === 'bite')) {
      const newTabJawStates = {
        ...tabJawStates,
        [activeTabId]: {
          ...(tabJawStates[activeTabId] ?? { upper: false, lower: false, bite: false }),
          ...(activeAdditionalBite ? {} : { [currentJaw]: true }),
        },
      };
      layerCoverage.current[activeCoverageKey] = { arch: displayedArch, coverage: 'full' };
      setCoverageVersion(v => v + 1);
      pushCoverage();
      undoHistory.push(
        { tabJawStates: newTabJawStates, scannedTabs: [...new Set([...scannedTabs, activeTabId])], activeTabId, tabs, currentJaw },
        activeAdditionalBite ? `Scanned ${activeAdditionalBite} bite` : `Scanned ${currentJaw} jaw`
      );
      if (!activeAdditionalBite) setTabJawScanned(activeTabId, currentJaw);

      if (currentJaw === 'bite' && !referenceBiteLayerId) {
        setReferenceBiteLayerId(activeTabId);
      }

      setScannedTabs(prev => new Set([...prev, activeTabId]));
      setTabs(prevTabs =>
        prevTabs.map(tab => (tab.id === activeTabId ? { ...tab, hasScanned: true } : tab))
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanProgress, isScanning]);

  // Send scanned layers to parent whenever tabs or scannedTabs change
  useEffect(() => {
    if (onScannedLayersChange) {
      // Filter tabs that have any scan data and map with per-tab jaw states
      const completedLayers = tabs
        .filter(tab => scannedTabs.has(tab.id))
        .map(tab => ({
          id: tab.id,
          label: tab.label,
          type: tab.type,
          scannedJaws: getTabJawState(tab.id)
        }));
      
      onScannedLayersChange(completedLayers);
    }
  }, [tabs, scannedTabs, tabJawStates, workflow, onScannedLayersChange]);

  // Notify parent of bite options whenever they change
  useEffect(() => {
    onBiteOptionsChange?.(selectedBiteOptions);
  }, [selectedBiteOptions, onBiteOptionsChange]);

  const closeMoveToPretreatmentModal = () => {
    setShowMoveToPretreatmentModal(false);
    setPendingPreTreatmentTabId(null);
    pendingPreTreatmentTabIdRef.current = null;
  };

  // The tabs including the pending pre-treatment layer — it may already exist (empty), or be new
  const tabsWithPretreatment = (pretreatmentId: string) =>
    tabs.some(tab => tab.id === pretreatmentId)
      ? tabs
      : [{ id: pretreatmentId, label: "Pre-treatment", type: "pre-treatment" as const }, ...tabs];

  // Handle modal "Yes" - Move scan to pre-treatment
  const handleMoveToPretreatment = () => {
    const pretreatmentId = pendingPreTreatmentTabIdRef.current;
    const treatmentTab = findScannedTreatmentTab();
    if (!treatmentTab || !pretreatmentId) { closeMoveToPretreatmentModal(); return; }

    const oldTabId = treatmentTab.id;
    const movedJaws = getTabJawState(oldTabId);
    const newTabs = tabsWithPretreatment(pretreatmentId).map(tab =>
      tab.id === oldTabId ? { ...tab, hasScanned: false }
      : tab.id === pretreatmentId ? { ...tab, hasScanned: true }
      : tab
    );
    const newJawStates = {
      ...tabJawStates,
      [oldTabId]: { upper: false, lower: false, bite: false },
      [pretreatmentId]: movedJaws,
    };
    const newScannedTabs = [...new Set([...[...scannedTabs].filter(id => id !== oldTabId), pretreatmentId])];
    const movedKeyPrefix = `${oldTabId}:`;
    applyCoverage(Object.fromEntries(
      Object.entries(layerCoverage.current).map(([key, value]) => [
        key.startsWith(movedKeyPrefix) ? `${pretreatmentId}:${key.slice(movedKeyPrefix.length)}` : key,
        value,
      ])
    ));
    const firstMovedJaw = movedJaws.upper ? 'upper' : movedJaws.lower ? 'lower' : movedJaws.bite ? 'bite' : 'upper';

    setTabs(newTabs);
    setTabJawStates(newJawStates);
    setScannedTabs(new Set(newScannedTabs));
    if (referenceBiteLayerId === oldTabId) setReferenceBiteLayerId(pretreatmentId);

    // Switch to the pre-treatment tab (to show the moved scan)
    setActiveTabId(pretreatmentId);
    setActiveBiteOptions([]);
    setCurrentJaw(firstMovedJaw);

    pushCoverage();
    undoHistory.push(
      { tabJawStates: newJawStates, scannedTabs: newScannedTabs, activeTabId: pretreatmentId, tabs: newTabs, currentJaw: firstMovedJaw },
      "Moved scan to pre-treatment"
    );
    closeMoveToPretreatmentModal();
  };
  
  // Handle modal "No" - Keep treatment scan as is and open an empty pre-treatment, ready to scan from scratch
  const handleKeepTreatmentScan = () => {
    if (pendingPreTreatmentTabId) {
      const newTabs = tabsWithPretreatment(pendingPreTreatmentTabId);
      moveAskedRef.current.add(pendingPreTreatmentTabId);
      setTabs(newTabs);
      setActiveTabId(pendingPreTreatmentTabId);
      setActiveBiteOptions([]);
      setCurrentJaw('upper'); // Default to upper jaw view, ready to scan

      if (newTabs !== tabs) {
        pushCoverage();
        undoHistory.push(
          { tabJawStates, scannedTabs: [...scannedTabs], activeTabId: pendingPreTreatmentTabId, tabs: newTabs, currentJaw: 'upper' },
          'Added "Pre-treatment" tab'
        );
      }
    }
    closeMoveToPretreatmentModal();
  };

  // Facelift: switch layer
  const handleSelectLayer = (tabId: string) => {
    if (tabId === activeTabId) return;
    const tab = tabs.find(t => t.id === tabId);

    // Moving to an empty pre-treatment while the treatment layer has a scan: offer to move it (asked once).
    if (tab?.type === 'pre-treatment' && !layerHasScan(tabId) && !moveAskedRef.current.has(tabId) && findScannedTreatmentTab()) {
      setPendingPreTreatmentTabId(tabId);
      pendingPreTreatmentTabIdRef.current = tabId;
      setShowMoveToPretreatmentModal(true);
      return;
    }

    setIsScanning(false);
    setScanProgress(0);
    setActiveBiteOptions([]);
    setActiveTabId(tabId);

    // Open the layer on a jaw that has a scan, keeping the current jaw when it does
    const jaws = getTabJawState(tabId);
    if (!(currentJaw && jaws[currentJaw])) {
      const scannedJaw = (['upper', 'lower', 'bite'] as const).find(jaw => jaws[jaw]);
      if (scannedJaw) setCurrentJaw(scannedJaw);
    }
  };

  // The layer every workflow starts with — it cannot be removed
  const baseLayerId = workflowTabConfigs[workflow][0].id;

  // Facelift: remove an empty layer (X on the tab)
  const handleRemoveLayer = (tabId: string) => {
    if (tabId === baseLayerId || layerHasScan(tabId)) return;
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    const newActiveId = tabId === activeTabId ? baseLayerId : activeTabId;
    setTabs(newTabs);
    if (newActiveId !== activeTabId) handleSelectLayer(newActiveId);
    handleDeleteTab(tabId, newTabs, newActiveId);
  };

  // Facelift: tick / untick an additional bite in the add menu
  const handleBiteOptionsChange = (options: string[]) => {
    setSelectedBiteOptions(options);
    setBiteOptionsVisible(options.length > 0);
    if (activeBiteOptions.some(option => !options.includes(option))) {
      setIsScanning(false);
      setScanProgress(0);
      setActiveBiteOptions([]);
    }
  };

  // Handle tab deletion cleanup - clean up orphaned jaw states and scanned tabs
  const handleDeleteTab = (tabId: string, newTabs = tabs.filter(tab => tab.id !== tabId), newActiveId = activeTabId === tabId ? newTabs[0]?.id ?? '' : activeTabId) => {
    const deletedLabel = tabs.find(t => t.id === tabId)?.label ?? tabId;
    const newScannedTabs = [...scannedTabs].filter(id => id !== tabId);
    const newTabJawStates = Object.fromEntries(Object.entries(tabJawStates).filter(([id]) => id !== tabId));
    layerCoverage.current = Object.fromEntries(Object.entries(layerCoverage.current).filter(([key]) => !key.startsWith(`${tabId}:`)));
    pushCoverage();
    undoHistory.push(
      { tabJawStates: newTabJawStates, scannedTabs: newScannedTabs, activeTabId: newActiveId, tabs: newTabs, currentJaw },
      `Deleted scan "${deletedLabel}"`
    );
    setScannedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete(tabId);
      return newSet;
    });
    setTabJawStates(prev => {
      const newStates = { ...prev };
      delete newStates[tabId];
      return newStates;
    });
  };

  // ─── Swap tool (facelift) ──────────────────────────────────────────────────
  const slotKey = (slot: ScanSlot) => coverageKeyFor(slot.tabId, slot.jaw, slot.bite);
  const isSlotOccupied = (slot: ScanSlot) => !!layerCoverage.current[slotKey(slot)];
  const viewedSlot: ScanSlot = {
    tabId: activeTabId,
    jaw: selectedJaw,
    ...(activeAdditionalBite ? { bite: activeAdditionalBite } : {}),
  };
  // Same rule as the legacy jaw selector: these layers have no bite
  const swapLayers: SwapLayer[] = tabs.map(tab => ({
    id: tab.id,
    label: tab.label,
    acceptsBite: tab.label !== "Denture copy" && !(tab.type === "additional" && workflow === "dentures"),
  }));
  // Additional bites in the toolbar, plus any that still hold a scan
  const swapBiteOptions = [...new Set([
    ...selectedBiteOptions,
    ...Object.keys(layerCoverage.current).map(key => key.split(':')[2]).filter((bite): bite is string => !!bite),
  ])];

  const showSlot = (slot: ScanSlot) => {
    setIsScanning(false);
    setScanProgress(0);
    setActiveTabId(slot.tabId);
    setCurrentJaw(slot.jaw);
    setActiveBiteOptions(slot.bite ? [slot.bite] : []);
    if (slot.bite && !selectedBiteOptions.includes(slot.bite)) setSelectedBiteOptions([...selectedBiteOptions, slot.bite]);
  };

  // Re-place scans, all in one undo step. Every scan on a destination must itself be moving, so nothing is ever overwritten.
  const applyArrangement = (changes: { from: ScanSlot; to: ScanSlot }[], label: string, show: ScanSlot) => {
    const movingKeys = new Set(changes.map(c => slotKey(c.from)));
    if (isScanning || changes.length === 0) return false;
    if (changes.some(c => !isSlotOccupied(c.from) || (isSlotOccupied(c.to) && !movingKeys.has(slotKey(c.to))))) return false;

    // Make the state before the action the one Undo returns to, hand-painted coverage included
    if (undoHistory.past.length === 0 && undoHistory.currentLabel === "") {
      undoHistory.push({ tabJawStates, scannedTabs: [...scannedTabs], activeTabId, tabs, currentJaw }, "Before swap");
    }
    coverageStack.current[coverageStack.current.length - 1] = { ...layerCoverage.current };

    // "Jaw scanned" travels with the scan (additional bites are tracked by coverage only)
    const isJawDone = (slot: ScanSlot) => (slot.bite ? isSlotOccupied(slot) : getTabJawState(slot.tabId)[slot.jaw]);
    const newStore = { ...layerCoverage.current };
    const newJawStates = { ...tabJawStates };
    const setJawDone = (slot: ScanSlot, done: boolean) => {
      if (slot.bite) return;
      newJawStates[slot.tabId] = { ...(newJawStates[slot.tabId] ?? { upper: false, lower: false, bite: false }), [slot.jaw]: done };
    };
    changes.forEach(({ from }) => { delete newStore[slotKey(from)]; setJawDone(from, false); });
    changes.forEach(({ from, to }) => {
      newStore[slotKey(to)] = layerCoverage.current[slotKey(from)];
      setJawDone(to, isJawDone(from));
    });

    const hasScan = (tabId: string) => Object.keys(newStore).some(key => key.startsWith(`${tabId}:`));
    const newScannedTabs = tabs.map(tab => tab.id).filter(hasScan);
    const newTabs = tabs.map(tab => ({ ...tab, hasScanned: hasScan(tab.id) }));

    applyCoverage(newStore);
    setTabJawStates(newJawStates);
    setScannedTabs(new Set(newScannedTabs));
    setTabs(newTabs);
    if (referenceBiteLayerId && !newJawStates[referenceBiteLayerId]?.bite) {
      setReferenceBiteLayerId(changes.find(c => c.from.tabId === referenceBiteLayerId && c.from.jaw === 'bite' && !c.from.bite && !c.to.bite)?.to.tabId ?? null);
    }
    pushCoverage();
    undoHistory.push({ tabJawStates: newJawStates, scannedTabs: newScannedTabs, activeTabId: show.tabId, tabs: newTabs, currentJaw: show.jaw }, label);
    showSlot(show); // the scan stays on screen, now in its new position
    return true;
  };

  const slotName = (slot: ScanSlot) => `${tabs.find(tab => tab.id === slot.tabId)?.label} ${slotPosition(slot)}`;

  // Move a scan to another position; when that position holds a scan the two trade places
  const handleTransferScan = (from: ScanSlot, to: ScanSlot) => {
    const swapped = isSlotOccupied(to);
    const label = `${swapped ? "Swapped" : "Moved"} ${slotName(from)} ${swapped ? "with" : "to"} ${slotName(to)}`;
    const changes = [{ from, to }, ...(swapped ? [{ from: to, to: from }] : [])];
    if (applyArrangement(changes, label, to)) swapSteps.current.set(label, from);
  };

  // Layer map: confirm every drag at once and close
  const handleArrangeScans = (changes: { from: ScanSlot; to: ScanSlot }[], show: ScanSlot) => {
    const label = changes.length === 1 ? `Moved ${slotName(changes[0].from)} to ${slotName(changes[0].to)}` : "Swapped scans";
    if (applyArrangement(changes, label, show)) closeSwapPanel();
  };

  const openSwapPanel = () => {
    setIsUndoPanelOpen(false);
    setFeedbackActive(false);
    setIsPrepEditOpen(false);
    setIsSwapPanelOpen(true);
  };

  const closeSwapPanel = () => {
    setIsSwapPanelMoved(false);
    setIsSwapPanelOpen(false);
  };

  // Restore component state from a ScanSnapshot
  const restoreSnapshot = (snap: import("../hooks/useUndoHistory").ScanSnapshot) => {
    isRestoringRef.current = true;
    setTabs(snap.tabs as typeof tabs);
    setTabJawStates(snap.tabJawStates);
    setScannedTabs(new Set(snap.scannedTabs));
    setActiveTabId(snap.activeTabId);
    setCurrentJaw(snap.currentJaw);
    setIsScanning(false);
    setScanProgress(0);
    requestAnimationFrame(() => { isRestoringRef.current = false; });
  };

  const TOTAL_REVEAL_STEPS = 10;

  // Unified handler for undo tool actions
  const handleUndoAction = (action: "undo" | "redo" | "accept") => {
    if (action === "undo") {
      const removedJaw = currentJaw;
      const snap = undoHistory.undo();
      if (snap) {
        if (removedJaw && uiVariant !== 'facelift') {
          if (undoFlashTimerRef.current) clearTimeout(undoFlashTimerRef.current);
          setUndoFlash({ jaw: removedJaw, type: 'undo' });
          setUndoFlashKey(k => k + 1);
          undoFlashTimerRef.current = setTimeout(() => setUndoFlash(null), 1200);
        }
        setHasAppliedUndoState(false);
        restoreSnapshot(snap);
        setRevealStep(prev => Math.max(1, prev - 1));
        // Pop the top coverage, push it onto redo, restore the previous one
        const removed = coverageStack.current.pop();
        if (removed !== undefined) coverageRedoStack.current.push(removed);
        applyCoverage(coverageStack.current[coverageStack.current.length - 1] ?? {});
      }
    } else if (action === "redo") {
      const restoredJaw = undoHistory.future[0]?.currentJaw;
      const snap = undoHistory.redo();
      if (snap) {
        if (restoredJaw && uiVariant !== 'facelift') {
          if (undoFlashTimerRef.current) clearTimeout(undoFlashTimerRef.current);
          setUndoFlash({ jaw: restoredJaw, type: 'redo' });
          setUndoFlashKey(k => k + 1);
          undoFlashTimerRef.current = setTimeout(() => setUndoFlash(null), 1200);
        }
        setHasAppliedUndoState(false);
        restoreSnapshot(snap);
        setRevealStep(prev => Math.min(TOTAL_REVEAL_STEPS, prev + 1));
        // Pop from redo stack, push onto coverage stack, restore
        const redoSnap = coverageRedoStack.current.pop();
        if (redoSnap) {
          coverageStack.current.push(redoSnap);
          applyCoverage(redoSnap);
        }
      }
    } else if (action === "accept") {
      const jaw = currentJaw || 'upper';
      undoHistory.accept();
      coverageRedoStack.current = [];
      setHasAppliedUndoState(true);
      setCurrentJaw((prev) => prev ?? 'upper');
      if (uiVariant !== 'facelift') {
        if (undoFlashTimerRef.current) clearTimeout(undoFlashTimerRef.current);
        setUndoFlash({ jaw, type: 'accept' });
        setUndoFlashKey(k => k + 1);
        undoFlashTimerRef.current = setTimeout(() => setUndoFlash(null), 1600);
      }
      undoPanelCloseRef.current?.();
    }
  };

  // Jump to a specific history index (Option 2 timeline)
  const handleUndoJumpTo = (index: number) => {
    const totalSteps = undoHistory.past.length + undoHistory.future.length + 1;
    const mappedStep = totalSteps > 0 ? Math.max(1, Math.min(TOTAL_REVEAL_STEPS, Math.round(((index + 1) / totalSteps) * TOTAL_REVEAL_STEPS))) : TOTAL_REVEAL_STEPS;
    setRevealStep(mappedStep);
    const snap = undoHistory.jumpTo(index);
    if (snap) restoreSnapshot(snap);
  };

  // One bite: the one chosen before, else the bite on screen, else the first one scanned
  const oneBiteSlot = (() => {
    const bites = swapLayers.filter(l => l.acceptsBite).map((l): ScanSlot => ({ tabId: l.id, jaw: 'bite' })).filter(isSlotOccupied);
    if (biteSources?.bite && isSlotOccupied(biteSources.bite)) return biteSources.bite;
    return bites.find(slot => slot.tabId === activeTabId) ?? bites[0];
  })();
  // One bite: place the dragged scans and keep the chosen upper and lower
  const handleConfirmBite = (changes: { from: ScanSlot; to: ScanSlot }[], sources: BiteSources | null, show: ScanSlot) => {
    const moved = changes.length === 1 ? `Moved ${slotName(changes[0].from)} to ${slotName(changes[0].to)}` : "Swapped scans";
    if (changes.length > 0 && !applyArrangement(changes, moved, show)) return;
    closeSwapPanel();
    if (changes.length === 0) showSlot(show);
    if (!sources) return;
    const layerLabel = (id: string) => tabs.find(tab => tab.id === id)?.label;
    setBiteSources(sources);
    biteSourcesToast.show(`Bite${sources.bite ? ` from ${layerLabel(sources.bite.tabId)}` : ''}: upper from ${layerLabel(sources.upper)}, lower from ${layerLabel(sources.lower)}`);
  };

  // Shared by the swap panel and the draggable layer tabs
  const swapShared = {
    layers: swapLayers,
    biteOptions: swapBiteOptions,
    viewed: viewedSlot,
    scanAt: (slot: ScanSlot) => layerCoverage.current[slotKey(slot)],
    isScanning,
    onTransfer: handleTransferScan,
    canUndo: undoHistory.canUndo && swapSteps.current.has(undoHistory.currentLabel),
    onUndo: () => {
      const from = swapSteps.current.get(undoHistory.currentLabel);
      handleUndoAction("undo");
      if (from) showSlot(from);
    },
  };

  return (
    <div className="flex flex-col h-screen w-full relative overflow-hidden" style={{ background: uiVariant === 'facelift' ? '#f4f4f4' : canvasBg }}>
      {/* Scan Assist floating toggle — Option 2, fixed to bottom-left of viewport */}
      {!enableScanGuidance && scanAssistOption === 2 && (
        <div className="fixed bottom-4 right-4 z-[100]">
          <button
            onClick={() => onScanAssistEnabledChange?.(!scanAssistEnabled)}
            className="flex items-center gap-[10px] px-[14px] py-[10px] rounded-[10px] shadow-[0px_2px_8px_rgba(0,0,0,0.18)] transition-colors"
            style={{
              background: 'white',
              border: `1.5px solid ${scanAssistEnabled ? '#009ACE' : '#d1d1d1'}`,
            }}
          >
            <div
              className="relative flex-shrink-0 rounded-full transition-colors"
              style={{ width: 36, height: 20, background: scanAssistEnabled ? '#009ACE' : '#c4c4c4' }}
            >
              <div
                className="absolute top-[2px] rounded-full bg-white shadow transition-transform"
                style={{ width: 16, height: 16, transform: `translateX(${scanAssistEnabled ? 18 : 2}px)` }}
              />
            </div>
            <span style={{
              fontFamily: "'Avenir', 'Avenir Next', sans-serif",
              fontWeight: 500, fontSize: 14, color: '#3e3d40', userSelect: 'none',
            }}>
              Scan Assist
            </span>
          </button>
        </div>
      )}

      {/* Controls panel — draggable + collapsible when scan guidance is active (hidden when any toolbar tool is active) */}
      <div
        ref={panelRef}
        className={`${isPrepEditOpen ? 'z-[40]' : 'z-[60]'} ${isAnyToolActive || hideWorkflowSelector ? 'hidden' : ''}`}
        style={
          enableScanGuidance && panelPos
            ? { position: 'fixed', left: panelPos.x, top: panelPos.y, userSelect: 'none' }
            : { position: 'absolute', bottom: 16, left: 16 }
        }
      >
        {enableScanGuidance ? (
          /* Scan Guidance draggable panel */
          <div className="bg-white rounded-[10px] shadow-xl overflow-hidden" style={{ minWidth: 0 }}>
            {/* Drag handle + collapse button */}
            <div
              className="flex items-center justify-between gap-[8px] px-[12px] py-[8px] bg-gray-50 border-b border-gray-100 cursor-grab active:cursor-grabbing select-none"
              onMouseDown={onPanelDragStart}
            >
              <div className="flex items-center gap-[6px]">
                {/* Grip dots */}
                <svg width="10" height="16" viewBox="0 0 10 16" fill="none">
                  {[0,4,8,12].map(y => [0,4].map(x => (
                    <circle key={`${x}-${y}`} cx={x+1} cy={y+2} r="1.2" fill="#9ca3af"/>
                  )))}
                </svg>
                <span className="text-[11px] font-semibold text-gray-400 tracking-wide uppercase">Scan Guidance</span>
              </div>
              <button
                onMouseDown={e => e.stopPropagation()}
                onClick={() => setPanelCollapsed(v => !v)}
                className="flex items-center justify-center w-[22px] h-[22px] rounded hover:bg-gray-200 transition-colors"
                title={panelCollapsed ? 'Expand' : 'Collapse'}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  style={{ transform: panelCollapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <polyline points="18 15 12 9 6 15"/>
                </svg>
              </button>
            </div>

            {/* Collapsible content */}
            {!panelCollapsed && (
              <div className="p-[10px] flex flex-col gap-[8px]">
                {/* Direction buttons row */}
                <div className="flex flex-row flex-wrap items-center gap-[4px]">
                  {([
                    { id: 'fagwand-tilt3d',   label: '3D Tilt' },
                    { id: 'fagwand-spin3d',   label: '3D Spin' },
                    { id: 'fagwand-nod3d',    label: '3D Nod' },
                    { id: 'fagwand-sweep3d',  label: '3D Sweep' },
                    { id: 'fagwand-rock3d',   label: '3D Rock' },
                    { id: 'fagwand-tumble3d', label: '3D Tumble' },
                    { id: 'fagwand-wobble3d', label: '3D Wobble' },
                    { id: 'fagwand-tiltnod3d', label: '3D Tilt+Nod' },
                    { id: 'smart-nav',        label: 'Smart Nav' },
                  ] as const).map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => { setGuidanceMode(id); setGuidanceResetCounter(c => c + 1); }}
                      className={`px-[14px] py-[7px] rounded-[6px] transition-all text-center text-[13px] whitespace-nowrap ${
                        guidanceMode === id ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                      }`}
                      style={{ fontFamily: "'Roboto', sans-serif" }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Divider */}
                <div className="h-px bg-gray-100" />

                {/* Toggle buttons row */}
                <div className="flex flex-row flex-wrap items-center gap-[4px]">
                  {/* Lock model */}
                  <button
                    onClick={() => setLockModel(v => !v)}
                    title={lockModel ? 'Model locked' : 'Model free'}
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      lockModel ? 'bg-[#3e3d40] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {lockModel
                        ? <><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>
                        : <><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></>
                      }
                    </svg>
                    {lockModel ? 'Locked' : 'Lock model'}
                  </button>

                  {/* Arrows */}
                  <button
                    onClick={() => setShowArrows(v => !v)}
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      showArrows ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
                    </svg>
                    Arrows
                  </button>

                  {/* Ghost main */}
                  <button
                    onClick={() => setGhostMain(v => !v)}
                    title="Toggle main silhouette as ghost"
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      ghostMain ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2a7 7 0 0 0-7 7v5l-2 2v1h18v-1l-2-2V9a7 7 0 0 0-7-7z" strokeDasharray="4 2"/>
                      <path d="M9 20a3 3 0 0 0 6 0"/>
                    </svg>
                    Ghost main
                  </button>

                  {/* Hide main */}
                  <button
                    onClick={() => setHideMain(v => !v)}
                    title="Hide the main white silhouette"
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      hideMain ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {hideMain
                        ? <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>
                        : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
                      }
                    </svg>
                    {hideMain ? 'Main hidden' : 'Hide main'}
                  </button>

                  {/* Hide 3D model */}
                  <button
                    onClick={() => setHideModel(v => !v)}
                    title="Hide the 3D jaw model"
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      hideModel ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
                      {hideModel && <line x1="2" y1="2" x2="22" y2="22"/>}
                    </svg>
                    {hideModel ? 'Model hidden' : 'Hide model'}
                  </button>

                  {/* Sync main */}
                  <button
                    onClick={() => setSyncMain(v => !v)}
                    title="Main silhouette follows ghost animation"
                    className={`flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap ${
                      syncMain ? 'bg-[#009ace] text-white' : 'bg-gray-50 text-[#3e3d40] hover:bg-gray-100'
                    }`}
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                      <path d="M5 5v14" strokeDasharray="3 2"/>
                    </svg>
                    Sync main
                  </button>

                  {/* Restart ghost */}
                  <button
                    onClick={() => setGuidanceResetCounter(c => c + 1)}
                    title="Restart ghost animation"
                    className="flex items-center gap-[6px] px-[14px] py-[7px] rounded-[6px] transition-all text-[13px] whitespace-nowrap bg-gray-50 text-[#3e3d40] hover:bg-gray-100"
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 12a9 9 0 1 1 9 9"/><polyline points="3 3 3 12 12 12"/>
                    </svg>
                    Restart ghost
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {uiVariant === 'facelift' ? (
        <FaceliftHeader
          activeStep={1}
          uiVariant={uiVariant}
          onToggleUiVariant={onToggleUiVariant}
          onNavigateToRx={onNavigateToRx}
          onNavigateToScan={onNavigateToMultiLayer}
          onNavigateToView={onNavigateToView}
          onNavigateToSummary={onNavigateToSummary}
          canvasBg={canvasBg}
          onCanvasBgChange={onCanvasBgChange}
          scanAssistEnabled={scanAssistEnabled}
          onScanAssistEnabledChange={onScanAssistEnabledChange}
          hideVariantBadge={hideWorkflowSelector}
        />
      ) : (
        <Header
          activeSteps={{ stepIcon: true }}
          onStepToggle={(step) => {
            if (step === 'search') {
              onNavigateToView?.();
            } else if (step === 'rx') {
              onNavigateToRx?.();
            } else if (step === 'email') {
              onNavigateToSummary?.();
            }
          }}
          onNavigateToRx={onNavigateToRx}
          onNavigateToScan={onNavigateToMultiLayer}
          onNavigateToView={onNavigateToView}
          onNavigateToSummary={onNavigateToSummary}
          canvasBg={canvasBg}
          onCanvasBgChange={onCanvasBgChange}
          scanAssistEnabled={scanAssistEnabled}
          onScanAssistEnabledChange={onScanAssistEnabledChange}
          uiVariant={uiVariant}
          onToggleUiVariant={onToggleUiVariant}
        />
      )}

      {/* Chrome Tabs / Facelift Tabs - Below Header */}
      {uiVariant === 'facelift' ? (
        <TabsBarFacelift
          tabs={tabs.map(tab => ({ ...tab, hasScanned: layerHasScan(tab.id), removable: tab.id !== baseLayerId && !layerHasScan(tab.id) }))}
          activeTabId={activeTabId}
          setActiveTabId={handleSelectLayer}
          onAddTab={handleAddTab}
          onDeleteTab={handleRemoveLayer}
          workflow={workflow}
          selectedBiteOptions={selectedBiteOptions}
          onBiteOptionsChange={handleBiteOptionsChange}
          isSwapping={isSwapPanelOpen}
          onToggleSwap={hasDraggableTabs ? () => (isSwapPanelOpen ? closeSwapPanel() : openSwapPanel()) : undefined}
          dragScans={hasDraggableTabs && isSwapPanelOpen ? { ...swapShared, onViewSlot: showSlot } : undefined}
          onOpenSwap={hasEditInTabs ? openSwapPanel : undefined}
        />
      ) : (
        <div style={{ backgroundColor: tabs.find(tab => tab.id === activeTabId)?.type === 'pre-treatment' ? PRE_TREATMENT_BG : solidColor(canvasBg) }}>
          <ChromeTabs
            tabs={tabs}
            activeTabId={activeTabId}
            setActiveTabId={setActiveTabId}
            onAddTab={handleAddTab}
            selectedBiteOptions={selectedBiteOptions}
            onBiteOptionsChange={setSelectedBiteOptions}
            activeBiteOptions={activeBiteOptions}
            onBiteOptionClick={handleBiteOptionClick}
            onBiteOptionsVisibilityChange={setBiteOptionsVisible}
            workflow={workflow}
            setTabs={setTabs}
            hasStudyModelAdditionalBite={hasStudyModelAdditionalBite}
            onStudyModelAdditionalBiteToggle={() => setHasStudyModelAdditionalBite(!hasStudyModelAdditionalBite)}
            isScanning={isScanning}
            onDeleteTab={handleDeleteTab}
          />
        </div>
      )}
      
      {/* Main content area */}
      <div ref={canvasAreaRef} className="flex-1 relative" style={{ background: tabs.find(tab => tab.id === activeTabId)?.type === 'pre-treatment' ? PRE_TREATMENT_BG : uiVariant === 'facelift' ? '#f4f4f4' : canvasBg }}>
        {/* ToolbarScan - Fixed in top right corner */}
        <div ref={scanToolbarRef} className="absolute right-4 top-4 z-50">
          {uiVariant === 'facelift' ? (
            <ToolbarScanFacelift
              showBadge={!hideWorkflowSelector}
              activeTool={isUndoPanelOpen ? 5 : isSwapPanelOpen ? 4 : isMonochrome ? 0 : feedbackActive ? 1 : isPrepEditOpen ? 2 : null}
              // Monochrome and Feedback scan can be on together — each shows its own state
              activeTools={[isUndoPanelOpen && 5, isSwapPanelOpen && 4, isMonochrome && 0, feedbackActive && 1, isPrepEditOpen && 2, isScanTrimOpen && 3].filter((t): t is number => t !== false)}
              onToolClick={(i) => {
                // Swap shares the bottom of the canvas with the other tool panels
                if (i !== 0 && i !== 4) closeSwapPanel();
                if (i === 0) setIsMonochrome(v => !v);
                else if (i === 4) {
                  if (isSwapPanelOpen) closeSwapPanel();
                  else openSwapPanel();
                }
                else if (i === 1) {
                  // Feedback viewfinder and Undo panel share the bottom-left corner
                  setIsUndoPanelOpen(false);
                  setIsScanTrimOpen(false);
                  setFeedbackActive(v => !v);
                }
                else if (i === 2) setIsPrepEditOpen(v => !v);
                else if (i === 3) {
                  // Trim shares the bottom-left corner with Undo and the feedback viewfinder
                  setIsUndoPanelOpen(false);
                  setFeedbackActive(false);
                  setIsScanTrimOpen(v => !v);
                }
                else if (i === 5) {
                  setIsScanTrimOpen(false);
                  if (isUndoPanelOpen) { setIsUndoPanelOpen(false); return; }
                  undoPanelCloseRef.current = () => setIsUndoPanelOpen(false);
                  setFeedbackActive(false);
                  setUndoVariant(3);
                  setUndoPosition('left-bottom');
                  setCurrentJaw((prev) => prev ?? 'upper');
                  setIsUndoPanelOpen(true);
                }
              }}
              isCollapsed={isToolbarCollapsed}
              onToggleCollapse={() => setIsToolbarCollapsed(v => !v)}
              menuOption={toolbarMenuOption}
              labelFontSize={toolbarLabelFontSize}
              language={toolbarLanguage}
              onGuideScanChange={setIsFaceliftGuideScanActive}
              onFeedbackChange={setFeedbackActive}
              guideScanEnabled={scanAssistEnabled}
              hideSwap={hasDraggableTabs || hasEditInTabs}
            />
          ) : (
            <ToolbarScan
              showBadge={!hideWorkflowSelector}
              hideCopilot={true}
              menuOption={toolbarMenuOption}
              copilotActive={isCopilotActive}
              onPrepEditChange={setIsPrepEditOpen}
              onCopilotChange={setIsCopilotActive}
              onFeedbackChange={setFeedbackActive}
              onGuideScanChange={setIsFaceliftGuideScanActive}
              onCollapseChange={setIsToolbarCollapsed}
              onAnyToolActiveChange={setIsAnyToolActive}
              onMonochromeChange={setIsMonochrome}
              onUndoPanelOpenChange={(isOpen, closeHandler) => {
                setIsUndoPanelOpen(isOpen);
                undoPanelCloseRef.current = closeHandler ?? null;
                if (isOpen) {
                  setCurrentJaw((prev) => prev ?? 'upper');
                } else {
                  setIsMonochrome(false);
                }
              }}
              undoState={{
                canUndo: undoHistory.canUndo,
                canRedo: undoHistory.canRedo,
                stepInfo: undoHistory.stepInfo,
                lastLabel: undoHistory.currentLabel,
                past: undoHistory.past,
                future: undoHistory.future,
              }}
              onUndo={handleUndoAction}
              undoVariant={undoVariant}
              showScanAssistButton={!enableScanGuidance && scanAssistOption === 3}
              scanAssistEnabled={scanAssistEnabled}
              onScanAssistChange={onScanAssistEnabledChange}
              scanAssistOption={!enableScanGuidance ? scanAssistOption : undefined}
            />
          )}
        </div>



        {/* Undo variant switcher — draggable, toggle with 'E' key; hidden with the other floating panels on 'H' */}
        {isUndoPanelOpen && isSwitcherVisible && !hideWorkflowSelector && (
          <motion.div
            ref={switcherRef}
            drag
            dragMomentum={false}
            dragElastic={0}
            onDragEnd={(_e, info) => {
              setSwitcherDragPos(prev => ({
                x: (prev?.x ?? 0) + info.offset.x,
                y: (prev?.y ?? 0) + info.offset.y,
              }));
            }}
            style={switcherDragPos ? { x: switcherDragPos.x, y: switcherDragPos.y } : undefined}
            className={`absolute left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-1 bg-white/90 backdrop-blur-sm rounded-[16px] px-3 py-2 shadow-lg border border-black/8 cursor-grab active:cursor-grabbing ${undoVariant === 1 || undoVariant === 2 || undoVariant === 5 || undoVariant === 6 || undoVariant === 8 || undoVariant === 9 ? 'bottom-20' : 'bottom-4'}`}
          >
            {/* Drag handle */}
            <div className="w-8 h-1 rounded-full bg-black/15 mb-0.5" />
            {/* Variant row — fixed to the scanner panel in T+6/T+7 */}
            {!usesScannerUndoPanel && <div className="flex items-center gap-1">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium">UI:</span>
              {([1, 3, 8, 9] as const).map(v => (
                <button
                  key={v}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setUndoVariant(v)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    undoVariant === v
                      ? 'bg-[#009ACE] text-white'
                      : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {v === 1 ? 'Bordered' : v === 2 ? 'Borderless' : v === 3 ? 'Compact' : v === 4 ? 'Labeled' : v === 5 ? 'Pill' : v === 6 ? 'Icons' : v === 7 ? 'Stacked' : v === 8 ? 'H-Stack' : 'Labeled+'}
                </button>
              ))}
            </div>}
            {/* Position row */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium">Pos:</span>
              {(['left-bottom', 'center-bottom', 'under-toolbar'] as const).map(pos => (
                <button
                  key={pos}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setUndoPosition(pos)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    undoPosition === pos
                      ? 'bg-[#009ACE] text-white'
                      : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {pos === 'left-bottom' ? 'Left' : pos === 'center-bottom' ? 'Center' : 'Under toolbar'}
                </button>
              ))}
            </div>
            <span className="text-[9px] text-[#aaa] mt-0.5">Press E to hide</span>
          </motion.div>
        )}

        {/* Bite notification style switcher — hidden while Prep Copilot is open or panels toggled off with 'H' */}
        {!isCopilotActive && !hideWorkflowSelector && !isSwapOverlayOpen && (
        <motion.div
          drag
          dragMomentum={false}
          dragElastic={0}
          className="absolute right-4 top-[132px] z-[60] flex flex-col items-start gap-1 bg-white/90 backdrop-blur-sm rounded-[16px] px-3 py-2 shadow-lg border border-black/8 cursor-grab active:cursor-grabbing"
        >
          <div className="w-8 h-1 rounded-full bg-black/15 mb-0.5 self-center" />
          <span className="text-[10px] text-[#8a8a8a] font-medium">Bite alert:</span>
          <div className="flex items-center gap-1">
            {(["top", "under-tab", "bottom"] as const).map(style => (
              <button
                key={style}
                onPointerDown={e => e.stopPropagation()}
                onClick={() => setBiteNotifStyle(style)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  biteNotifStyle === style
                    ? 'bg-[#009ACE] text-white'
                    : 'text-[#3E3D40] hover:bg-gray-100'
                }`}
              >
                {style === "top" ? "Top center" : style === "under-tab" ? "Under tab" : "Bottom center"}
              </button>
            ))}
          </div>
        </motion.div>
        )}

        {/* T+ option picker — hidden with H key, and while the Swap panel uses the bottom of the canvas */}
        {!hideWorkflowSelector && !isSwapOverlayOpen && (
          <motion.div
            drag
            dragMomentum={false}
            dragElastic={0}
            className="absolute left-1/2 -translate-x-1/2 bottom-4 z-[70] flex flex-col items-center gap-1.5 bg-white/90 backdrop-blur-sm rounded-[16px] px-3 py-2 shadow-lg border border-black/8 cursor-grab active:cursor-grabbing"
          >
            <div className="w-8 h-1 rounded-full bg-black/15 mb-0.5" />
            <div className="flex items-center gap-1 flex-wrap justify-center" style={{ maxWidth: 380 }}>
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">T+</span>
              {([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as ToolbarMenuOption[]).map(opt => (
                <button
                  key={opt}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setToolbarMenuOption(opt)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    toolbarMenuOption === opt
                      ? 'bg-[#009ACE] text-white'
                      : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-center">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Undo tips</span>
              {([
                { id: 'auto' as const, label: `First ${UNDO_TIP_AUTO_SHOWS} times · ${Math.min(undoTipShows, UNDO_TIP_AUTO_SHOWS)}/${UNDO_TIP_AUTO_SHOWS}`, active: undoTipShows < UNDO_TIP_AUTO_SHOWS && undoInfoPanelMode === null },
                { id: 'tooltip' as const, label: 'Tooltip', active: undoTipShows >= UNDO_TIP_AUTO_SHOWS && undoInfoPanelMode === null },
                { id: 'video' as const, label: 'Video', active: undoInfoPanelMode === 'video' },
                { id: 'instruction' as const, label: 'Instruction card', active: undoInfoPanelMode === 'instruction' },
              ]).map(opt => (
                <button
                  key={opt.id}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setUndoTipStage(opt.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    opt.active ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-center">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Label size</span>
              {([12, 14, 16, 18] as const).map(size => (
                <button
                  key={size}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setToolbarLabelFontSize(size)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    toolbarLabelFontSize === size
                      ? 'bg-[#009ACE] text-white'
                      : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            {uiVariant === 'facelift' && (
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Next scan</span>
                {[{ wrong: false, label: 'Correct arch' }, { wrong: true, label: 'Wrong arch' }].map(opt => (
                  <button
                    key={opt.label}
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => setDemoWrongArch(opt.wrong)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      demoWrongArch === opt.wrong ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 flex-wrap justify-center">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Demo</span>
              <button
                onPointerDown={e => e.stopPropagation()}
                onClick={playScanDemo}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors bg-[#009ACE] text-white"
              >
                {scanDemoId ? 'Restart scan demo' : 'Play scan demo'}
              </button>
              {!!scanDemoId && (
                <button
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setScanDemoId(0)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors text-[#3E3D40] hover:bg-gray-100"
                >
                  Stop
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-center">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">3D model</span>
              {(Object.keys(MODEL_SETS) as ModelSetId[]).map(id => (
                <button
                  key={id}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setModelSet(id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    modelSet === id ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {MODEL_SETS[id].label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-center">
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Lang</span>
              {([{ id: 'en', label: 'EN' }, { id: 'fr', label: 'FR' }, { id: 'de', label: 'DE' }] as const).map(lang => (
                <button
                  key={lang.id}
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setToolbarLanguage(lang.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    toolbarLanguage === lang.id
                      ? 'bg-[#009ACE] text-white'
                      : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <span className="text-[9px] text-[#aaa]">Press H to hide</span>
          </motion.div>
        )}

        {/* Left side - JawSelector - stays in fixed position (hidden when Copilot active) */}
        <div
          ref={jawColumnRef}
          className={`absolute left-4 flex flex-col items-start gap-8 z-50 transition-all duration-200 top-4 ${isCopilotActive ? 'hidden' : ''}`}
        >
          <div className="w-[232px] self-start">
            {/* Bite Toolbar - Show above jaw selector when additional bites are selected */}
            {selectedBiteOptions.length > 0 && (
              <motion.div 
                className="mb-[16px]"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.95 }}
                transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
              >
                <BiteToolbarContainer
                  selectedBiteOptions={selectedBiteOptions}
                  activeBite={activeBiteOptions[0]}
                  onBiteClick={(bite) => handleBiteOptionClick(bite)}
                  onBiteToggle={(bite) => handleBiteToggle(bite)}
                  compact={uiVariant === 'facelift'}
                />
              </motion.div>
            )}

            {/* Jaw Selector - 3 states: Upper active, Lower active, Both active */}
            {uiVariant === 'facelift' ? (
              <JawSelectorFacelift
                currentJaw={currentJaw}
                onJawChange={(jaw) => handleJawClick(jaw)}
              />
            ) : (() => {
              const activeTabForBite = tabs.find(tab => tab.id === activeTabId);
              const isBiteAvailableOnTab =
                activeTabForBite?.label !== "Denture copy" &&
                !(activeTabForBite?.type === "additional" && workflow === "dentures");
              return (
            <motion.div
              className="relative w-[232px] h-[432px]"
              layout
              transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
            >
              {/* Render the appropriate jaw state */}
              {currentJaw === 'bite' ? (
                <UiJawBoth />
              ) : currentJaw === 'lower' ? (
                <UiJawLower />
              ) : (
                <UiJawUpper />
              )}

              {/* Click areas overlaid on the jaw selector */}
              {/* Upper Jaw Click Area */}
              <div
                className="absolute top-0 left-0 right-0 h-[40%] cursor-pointer z-10"
                onClick={handleUpperJawClick}
              />
              {/* Bite/Both Click Area — hidden for Copy Denture and Additional scan in dentures workflow */}
              {isBiteAvailableOnTab && (
              <div
                className="absolute top-[38%] left-[15%] right-[15%] h-[24%] cursor-pointer z-10"
                onClick={handleBiteClick}
              />
              )}
              {/* Lower Jaw Click Area */}
              <div
                className="absolute bottom-0 left-0 right-0 h-[40%] cursor-pointer z-10"
                onClick={handleLowerJawClick}
              />
            </motion.div>
            );
            })()}

            {/* Jaw Scan Button */}
            <div className="mt-[16px] w-full">
              {(() => {
                const jawState = getTabJawState(activeTabId);
                const biteScannedOnReference = referenceBiteLayerId
                  ? getTabJawState(referenceBiteLayerId).bite
                  : jawState.bite;
                const isAlreadyScanned = uiVariant === 'facelift' ? isActiveJawScanned : !!(currentJaw && (
                  currentJaw === 'bite'
                    ? (biteScannedOnReference && !activeBiteOptions.includes('Left lateral'))
                    : (jawState[currentJaw as keyof typeof jawState] && !activeBiteOptions.includes('Left lateral'))
                ));
                const isDisabled = !currentJaw || isScanning || isAlreadyScanned;
                const jawLabel = activeBiteOptions.length > 0
                  ? getBiteDisplayName(activeBiteOptions[0])
                  : currentJaw === 'bite' ? 'Bite' : currentJaw === 'lower' ? 'Lower' : 'Upper';
                return (
                  <button
                    onClick={handleWandScan}
                    disabled={isDisabled}
                    className={`relative w-full rounded-[4px] overflow-hidden transition-all group ${
                      !isDisabled ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {/* Background */}
                    <div className="absolute inset-0 rounded-[4px] bg-white" />
                    {/* Scan line sweeping bottom → top */}
                    <AnimatePresence>
                      {isScanning && (
                        <motion.div
                          key="scan-line"
                          className="absolute left-0 right-0 h-[2px] bg-[#009ACE]/70 z-10"
                          style={{ boxShadow: '0 0 6px 2px rgba(0,154,206,0.4)' }}
                          initial={{ bottom: '0%' }}
                          animate={{ bottom: ['0%', '100%', '0%'] }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}
                    </AnimatePresence>
                    {/* Row: jaw name centered */}
                    <div className="relative flex flex-row items-center justify-center px-[16px] py-[12px]">
                      <p className="font-['Roboto',sans-serif] font-normal leading-[28px] text-[#3e3d40] text-[18px] text-center" style={{ fontVariationSettings: "'wdth' 100" }}>
                        {jawLabel}
                      </p>
                    </div>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
        
        {/* Bottom left: Prep Edit Panel or Rectangle (hidden when any toolbar tool is active, except Prep Edit itself) */}
        <div className={`absolute bottom-4 left-4 z-50 ${(isAnyToolActive && !isPrepEditOpen) || isUndoPanelOpen || isSwapOverlayOpen || isScanTrimOpen ? 'hidden' : ''}`}>
          {isPrepEditOpen ? (
            uiVariant === 'facelift' ? (
              <PrepEditPanelFacelift onClose={() => setIsPrepEditOpen(false)} />
            ) : (
              <div className="w-[284px]">
                <PrepEditPanel />
              </div>
            )
          ) : (
            <div style={{ width: 363, aspectRatio: '363/198' }}>
              <Rectangle22322 />
            </div>
          )}
        </div>

        {/* Swap — the popup or the panel; with draggable tabs there is nothing to open */}
        {isSwapPanelOpen && !hasDraggableTabs && uiVariant === 'facelift' && !isCopilotActive && (
          <div
            key={`${swapConcept}-${swapPanelPos}`}
            // Above the wand canvases (z 199–200)
            className={`absolute z-[210] ${isSwapUnderToolbar ? 'right-4' : swapPanelFit.besideJaws ? 'bottom-4 left-[264px]' : 'bottom-4 left-4'}`}
            style={isSwapUnderToolbar ? { top: swapPanelFit.top } : undefined}
          >
            <SwapPanelFacelift
              {...swapShared}
              variant={swapConcept === 'panel' ? 'panel' : 'map'}
              layout={swapConcept === 'layer-columns' || swapConcept === 'position-columns' || swapConcept === 'one-bite' ? swapConcept : 'rows'}
              biteSlot={oneBiteSlot}
              biteSources={biteSources}
              onConfirmBite={handleConfirmBite}
              onArrange={handleArrangeScans}
              onClose={closeSwapPanel}
              boundsRef={canvasAreaRef}
              onPanelMoved={() => setIsSwapPanelMoved(true)}
              panelMaxHeight={swapPanelFit.maxHeight}
            />
          </div>
        )}

        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[210] pointer-events-none">
          <UndoToast message={biteSourcesToast.message} visible={biteSourcesToast.visible} />
        </div>

        {/* Swap concept switcher and the dev Pick / Wand chips (prototype controls) — hidden with H key */}
        {(isSwapPanelOpen || hasDraggableTabs || hasEditInTabs) && uiVariant === 'facelift' && !isCopilotActive && (hideWorkflowSelector ? (
          <style>{`[data-element-picker="toggle"],[data-element-picker="wandbtn"],[data-element-picker="wand"]{display:none!important}`}</style>
        ) : (
          <>
            {/* The panel opens where the chips sit — park them bottom right meanwhile */}
            {swapConcept === 'panel' && !isSwapUnderToolbar && (
              <style>{`[data-element-picker="toggle"]{left:auto!important;right:104px;bottom:68px!important}[data-element-picker="wandbtn"]{left:auto!important;right:12px;bottom:68px!important}`}</style>
            )}
            <div className={`absolute flex gap-1 w-fit whitespace-nowrap bg-white/90 backdrop-blur-sm rounded-[16px] px-3 py-2 shadow-lg border border-black/8 ${
              hasDraggableTabs || (hasEditInTabs && !isSwapPanelOpen) ? 'z-[60] top-4 left-[264px] items-center'
              : swapConcept !== 'panel' ? 'z-[100000] left-4 bottom-[64px] flex-col items-start'
              : `z-[210] bottom-4 items-center ${isSwapUnderToolbar ? 'left-[264px]' : swapPanelFit.besideJaws ? 'left-[618px]' : 'left-[370px]'}`
            }`}>
              <span className="text-[11px] text-[#8a8a8a] mr-1 font-medium shrink-0">Swap concept</span>
              {([
                { id: 'map', label: '1 Layer map' },
                { id: 'tabs', label: '2 Carry and place' },
                { id: 'panel', label: '3 Layer map panel' },
                { id: 'edit', label: '4 Swap in tabs' },
                { id: 'layer-columns', label: '5 Layer columns' },
                { id: 'position-columns', label: '6 Position columns' },
                { id: 'one-bite', label: '7 One bite' },
              ] as const).map(opt => (
                <button
                  key={opt.id}
                  onClick={() => {
                    setSwapConcept(opt.id);
                    setIsSwapPanelMoved(false);
                    // Concept 4 starts from its Swap button, so that is what shows first
                    if (opt.id === 'edit') closeSwapPanel();
                    else if (!isSwapPanelOpen) openSwapPanel();
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    swapConcept === opt.id ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              {swapConcept === 'panel' && (
                <>
                  <span className="text-[11px] text-[#8a8a8a] ml-2 mr-1 font-medium shrink-0">Pos</span>
                  {([
                    { id: 'left-bottom', label: 'Left' },
                    { id: 'under-toolbar', label: 'Under toolbar' },
                  ] as const).map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => { setSwapPanelPos(opt.id); setIsSwapPanelMoved(false); }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                        swapPanelPos === opt.id ? 'bg-[#009ACE] text-white' : 'text-[#3E3D40] hover:bg-gray-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </>
              )}
            </div>
          </>
        ))}

        {/* Facelift Trim tool panel — bottom left */}
        {uiVariant === 'facelift' && isScanTrimOpen && (
          <div className="absolute bottom-4 left-4 z-50">
            <TrimPanelFacelift
              layerLabel={tabs.find(tab => tab.id === activeTabId)?.label ?? 'Treatment scan'}
              onClose={() => setIsScanTrimOpen(false)}
            />
          </div>
        )}

        {/* Undo panels — positioned based on undoPosition state */}
        {isUndoPanelOpen && (
          <div className={`absolute z-50 ${
            undoPosition === 'left-bottom' ? 'bottom-4 left-4' :
            undoPosition === 'center-bottom' ? 'bottom-4 left-1/2 -translate-x-1/2' :
            'top-[108px] right-4'
          }`}>
            <AnimatePresence>
              {/* T+6 and T+7 (the dropdown options) use the scanner-style panel */}
              {usesScannerUndoPanel && (
                <UndoToolScanner
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                  onClose={() => undoPanelCloseRef.current?.()}
                  explainer={undoTipMode ? {
                    placement: undoPosition === 'under-toolbar' ? 'bottom' : 'top',
                    variant: undoTipMode,
                    onDismiss: dismissUndoTip,
                  } : undefined}
                  onShowExplainer={() => setUndoTipMode(undoTipShowsRef.current < UNDO_TIP_AUTO_SHOWS ? 'coach' : 'tooltip')}
                  infoPanelMode={undoInfoPanelMode}
                  onInfoPanelModeChange={setUndoInfoPanelMode}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 1 && (
                <UndoFilmstripChip
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 2 && (
                <UndoBorderlessChip
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 3 && (
                <UndoCompactBar
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                  onClose={() => undoPanelCloseRef.current?.()}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 4 && (
                <UndoLabeledList
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                  onClose={() => undoPanelCloseRef.current?.()}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 5 && (
                <UndoPill
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 6 && (
                <UndoIconsOnly
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 7 && (
                <UndoStacked
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 8 && (
                <UndoHorizontalStacked
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
              {!usesScannerUndoPanel && undoVariant === 9 && (
                <UndoLabeledChip
                  canUndo={undoHistory.canUndo}
                  canRedo={undoHistory.canRedo}
                  onUndo={() => handleUndoAction("undo")}
                  onRedo={() => handleUndoAction("redo")}
                  onAccept={() => handleUndoAction("accept")}
                />
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Scan Guidance 3D Viewer — always visible on scan page (copilot hides it) */}
        {!isCopilotActive && (
          <div
            className="absolute inset-0 z-0"
            // The Swap panel covers a corner of the canvas — shift the scan so all of it stays visible
            style={{ pointerEvents: 'auto', ...(isSwapPanelOpen && swapConcept === 'panel' && !isSwapPanelMoved && uiVariant === 'facelift' ? isSwapUnderToolbar ? (window.innerWidth < 1400 ? { right: 260, bottom: 200 } : { right: 180 }) : (swapPanelFit.besideJaws || window.innerWidth < 1400 ? { left: 220, bottom: 200 } : { left: 260 }) : {}) }}
            onMouseEnter={handleModelHoverStart}
            onMouseLeave={handleModelHoverEnd}
            onMouseMove={handleModelMouseMove}
          >
            <ScanGuidanceViewer
              resetTrigger={guidanceResetCounter}
              fillTrigger={guidanceFillCounter}
              guidanceMode={guidanceMode}
              lockModel={lockModel}
              hideTopBar
              showArrows={(enableScanGuidance || guideScanActive) ? showArrows : false}
              pauseAnimation={hideWandAnim || (uiVariant === 'facelift' ? (!guideScanActive && !feedbackActive) : (!enableScanGuidance && !guideScanActive && !feedbackActive && !(scanAssistEnabled && scanAssistActive)))}
              ghostMain={ghostMain}
              syncMain={syncMain}
              hideMain={uiVariant === 'facelift' ? false : (!enableScanGuidance ? (scanAssistEnabled && scanAssistActive) : hideMain)}
              hideModel={hideModel}
              requireRightClick={enableScanGuidance}
              jaw={displayedArch}
              feedbackMode={feedbackActive || guideScanActive}
              scanFeedback={feedbackActive}
              revealDriven={uiVariant === 'facelift'}
              monochrome={isMonochrome}
              coverageApi={viewerCoverageApi}
              onCoverageApiReady={initFaceliftUndoDemo}
              coverageStore={layerCoverage}
              coverageKey={activeCoverageKey}
              coverageVersion={coverageVersion}
              onCoveragePainted={handleCoveragePainted}
              demoId={scanDemoId}
              onDemoEnd={() => setScanDemoId(0)}
            />
          </div>
        )}

        {/* Undo / redo flash overlay */}
        {undoFlash && !isCopilotActive && (
          <motion.div
            key={undoFlashKey}
            className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.1, times: [0, 0.08, 0.6, 1] }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: undoFlash.type === 'undo'
                  ? 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(80,120,220,0.4) 0%, rgba(40,80,180,0.15) 60%, transparent 100%)'
                  : undoFlash.type === 'accept'
                  ? 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0,180,100,0.35) 0%, rgba(0,140,70,0.12) 60%, transparent 100%)'
                  : 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0,180,230,0.4) 0%, rgba(0,130,200,0.15) 60%, transparent 100%)',
              }}
            />
            <div
              className="relative flex items-center gap-2"
              style={{
                background: 'rgba(0,0,0,0.58)',
                backdropFilter: 'blur(8px)',
                color: 'white',
                fontFamily: 'Roboto, sans-serif',
                fontSize: 14,
                fontWeight: 500,
                padding: '8px 18px',
                borderRadius: 8,
                boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
                letterSpacing: '0.01em',
              }}
            >
              <span style={{ fontSize: 18 }}>
                {undoFlash.type === 'undo' ? '↩' : undoFlash.type === 'accept' ? '✓' : '↪'}
              </span>
              <span>
                {undoFlash.type === 'accept'
                  ? 'Scan accepted'
                  : `${undoFlash.type === 'undo' ? 'Removed' : 'Restored'} · ${undoFlash.jaw === 'upper' ? 'Upper' : undoFlash.jaw === 'lower' ? 'Lower' : 'Both'} jaw`
                }
              </span>
            </div>
          </motion.div>
        )}

        {/* Scan Feedback Viewfinder — bottom-left, visible when feedback mode is active */}
        {feedbackActive && !isCopilotActive && !isUndoPanelOpen && !isSwapOverlayOpen && (
          <div className="absolute bottom-4 left-4 z-50 pointer-events-none" style={{ width: 363 }}>
            <svg width="100%" viewBox="0 0 363 198" fill="none" preserveAspectRatio="none" style={{ display: 'block', borderRadius: 8 }}>
              <path d="M0 8C0 3.58172 3.58172 0 8 0H355C359.418 0 363 3.58172 363 8V190C363 194.418 359.418 198 355 198H8C3.58173 198 0 194.418 0 190V8Z" fill="#363636" />
            </svg>
          </div>
        )}

        {/* Center Area - hidden when guidance viewer is showing (which is always except copilot) */}
        <div className={`absolute inset-0 flex items-center justify-center pointer-events-none ${!isCopilotActive ? 'hidden' : ''} ${isUndoPanelOpen ? 'z-[5]' : 'z-0'}`}>
          {/* 3D Teeth Model - Show when scanning, jaw scanned, or undo panel is open */}
          {(isScanning || isUndoPanelOpen || hasAppliedUndoState || (currentJaw && (
            currentJaw === 'bite'
              ? (
                  getTabJawState(activeTabId).upper ||
                  getTabJawState(activeTabId).lower ||
                  getTabJawState(activeTabId).bite ||
                  (referenceBiteLayerId ? getTabJawState(referenceBiteLayerId).bite : false)
                )
              : getTabJawState(activeTabId)[currentJaw]
          ))) && (() => {
            const activeTab = tabs.find(tab => tab.id === activeTabId);
            const isPreTreatment = activeTab?.type === 'pre-treatment';
            const isTreatmentFixedRestorative = activeTab?.type === 'treatment' && workflow === 'fixed-restorative';
            const isEmergenceProfile = activeTab?.label === 'Emergence profile';
            const isTreatmentCrown = activeTab?.label === 'Treatment scan' && workflow === 'crown';
            const isTreatmentImplant = activeTab?.label === 'Treatment scan' && workflow === 'implant-based';
            
            // Check if left lateral bite is active
            const isLeftLateralActive = activeBiteOptions.includes('Left lateral');
            
            return (
              <motion.div
                initial={{ opacity: isRestoringRef.current || isUndoPanelOpen ? 1 : 0 }}
                animate={{ opacity: isScanning ? scanProgress / 100 : 1 }}
                transition={{ opacity: { duration: isUndoPanelOpen ? 0 : 0.3 } }}
                key={`${currentJaw}-${activeTabId}-${isUndoPanelOpen ? 'undo' : 'scan'}-${isLeftLateralActive ? 'left-lateral' : ''}`}
                className="absolute inset-0 pointer-events-auto"
              >
                <JawPlyViewer
                  jaw={currentJaw || 'upper'}
                  monochrome={isMonochrome}
                  revealStep={(isUndoPanelOpen || hasAppliedUndoState) ? revealStep : TOTAL_REVEAL_STEPS}
                  showGhost={isUndoPanelOpen}
                  showMarkers={showToothMarkers}
                />
              </motion.div>
            );
          })()}
          
          {/* Scanning Wand Animation - Only show while scanning (hidden in canvas theme mode) */}
          {isScanning && !isCanvasThemeMode && (
            <motion.div
              className="absolute top-1/2 -translate-y-1/2"
              style={{ transformOrigin: 'bottom center' }}
              initial={{ opacity: 0, rotate: -55, x: -150 }}
              animate={{ 
                opacity: 1,
                rotate: [-55, -45, -35, -45, -55],
                x: [-150, -50, 150, -50, -150],
                y: [20, -10, 20, -10, 20],
              }}
              transition={{ 
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut",
                opacity: { duration: 0.3 },
              }}
            >
              <img src={imgScanWand} alt="Scanning wand" className="w-[450px] object-contain" />
            </motion.div>
          )}
        </div>

        {/* Prep Copilot — Prep Reduction QC: mark the prep, then verify margin /
            reduction / occlusal / interproximal / undercuts. z-40 sits BELOW the
            scan toolbar (z-50) so the toolbar's Prep Copilot button stays clickable
            and toggles the copilot open/closed. The copilot keeps its own controls
            clear of the top-right corner where the toolbar floats. */}
        {isCopilotActive && (
          <div className="absolute inset-0 z-40">
            <PrepQC onClose={() => setIsCopilotActive(false)} />
          </div>
        )}
      </div>

      {/* Move to Pre-treatment Modal */}
      {showMoveToPretreatmentModal && (
        <MoveToPretreatmentModal
          onYes={handleMoveToPretreatment}
          onNo={handleKeepTreatmentScan}
          uiVariant={uiVariant}
        />
      )}
    </div>
  );
}