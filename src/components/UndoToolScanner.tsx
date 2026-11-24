import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence, useDragControls } from "motion/react";
import { space, radius, font, color } from "../design-system/tokens";
import imgClose from "../assets/undo-tool/close.svg";
import imgUndo from "../assets/undo-tool/undo.svg";
import imgRedoDisabled from "../assets/undo-tool/redo-disabled.svg";
import undoDemoVideo from "figma:asset/undo-tool/undo-demo.webm";

interface UndoToolScannerProps {
  onUndo: () => void;
  onRedo: () => void;
  onAccept: () => void;
  onClose: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** First-use explainer; "top" opens above the panel, "bottom" below it */
  /** "coach" = full explainer card, "tooltip" = dark tooltip on the info button (after the first auto-shows) */
  explainer?: { placement: "top" | "bottom"; variant: "coach" | "tooltip"; onDismiss: () => void };
  /** Reopens the explainer from the info button in the header */
  onShowExplainer?: () => void;
  /** Tip style picked in Undo tips (Video / Instruction card); when provided, overrides the internal cycle */
  infoPanelMode?: null | "video" | "instruction";
  onInfoPanelModeChange?: (mode: null | "video" | "instruction") => void;
}

// Scanner palette from the Figma "Undo tool / Scanner" component (node 60:420)
const TEXT_PRIMARY = "#121212";
const TEXT_DISABLED = "rgba(0,0,0,0.2275)";
const BORDER_SUBTLE = "rgba(0,0,0,0.09)";
const HEADER_DIVIDER = "#e6e6e6";
const BODY_DIVIDER = "#e0e0e0";
// The design's disabled icon is the same glyph at this opacity
const DISABLED_ICON_OPACITY = 0.2275;
// Gray scan canvas the demo video is rendered on (shows while it loads)
const DEMO_VIDEO_BG = "#F4F4F4";

const roboto = { fontFamily: "Roboto, sans-serif", fontVariationSettings: '"wdth" 100' } as const;

/** Outlined circle info icon — matches the reference design, always #121212 */
function InfoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="8.5" stroke="#121212" strokeWidth="1.5" />
      <circle cx="10" cy="6.5" r="1.2" fill="#121212" />
      <rect x="8.9" y="9" width="2.2" height="5.5" rx="1.1" fill="#121212" />
    </svg>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center shrink-0 transition-colors hover:bg-black/5 active:bg-black/10 disabled:hover:bg-transparent disabled:cursor-not-allowed"
      style={{ width: 60, height: 60, padding: space[3], borderRadius: radius.md }}
    >
      {children}
    </button>
  );
}

/** Mini chip used in the explainer illustration */
function DemoChip({ children, active = false }: { children: React.ReactNode; active?: boolean }) {
  return (
    <div
      className="flex items-center justify-center bg-white"
      style={{
        ...roboto,
        gap: space[2],
        height: 30,
        padding: `0 ${space[2]}`,
        borderRadius: radius.md,
        border: `1.5px solid ${active ? color.primary : BORDER_SUBTLE}`,
        fontSize: font.size.sm,
        color: TEXT_PRIMARY,
      }}
    >
      {children}
    </div>
  );
}

/** Explainer for the Undo tool: title, illustration, short copy, Got it */
function UndoExplainer({ placement, onDismiss }: { placement: "top" | "bottom"; onDismiss: () => void }) {
  const arrowStyle: React.CSSProperties = placement === "top"
    ? { bottom: -6, borderRight: `1px solid ${BORDER_SUBTLE}`, borderBottom: `1px solid ${BORDER_SUBTLE}` }
    : { top: -6, borderLeft: `1px solid ${BORDER_SUBTLE}`, borderTop: `1px solid ${BORDER_SUBTLE}` };

  return (
    <motion.div
      role="dialog"
      aria-label="Undo tool"
      initial={{ opacity: 0, y: placement === "top" ? 8 : -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: placement === "top" ? 8 : -8, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
      className="absolute bg-white"
      style={{
        left: 0,
        width: 320,
        borderRadius: radius.lg,
        boxShadow: "0px 4px 24px 0px rgba(0,0,0,0.2), 0px 2px 6px 0px rgba(0,0,0,0.13)",
        ...(placement === "top" ? { bottom: "calc(100% + 12px)" } : { top: "calc(100% + 12px)" }),
      }}
    >
      {/* Pointer toward the Undo panel */}
      <div className="absolute bg-white" style={{ left: 36, width: 12, height: 12, transform: "rotate(45deg)", ...arrowStyle }} />

      <div className="relative overflow-hidden" style={{ borderRadius: radius.lg }}>
        {/* Header */}
        <div className="flex items-center" style={{ gap: space[3], padding: `${space[3]} ${space[4]}` }}>
          <p style={{ ...roboto, margin: 0, flex: 1, fontSize: font.size.lg, fontWeight: font.weight.medium, lineHeight: "24px", color: TEXT_PRIMARY }}>
            Undo your last scan
          </p>
          <button
            type="button"
            aria-label="Close"
            onClick={onDismiss}
            className="shrink-0 flex items-center justify-center rounded-[4px] transition-colors hover:bg-black/5"
            style={{ width: 28, height: 28 }}
          >
            <img src={imgClose} alt="" width={20} height={20} className="block" />
          </button>
        </div>

        {/* Illustration: the three panel actions */}
        <div
          className="flex flex-row items-center"
          style={{
            gap: space[2],
            padding: `${space[3]} ${space[4]}`,
            background: "linear-gradient(135deg, #E0F2FE 0%, #F4F9FC 100%)",
          }}
        >
          <DemoChip active>
            <img src={imgUndo} alt="" width={16} height={16} className="block" />
            Undo
          </DemoChip>
          <DemoChip>
            <img src={imgUndo} alt="" width={16} height={16} className="block" style={{ transform: "scaleX(-1)" }} />
            Redo
          </DemoChip>
          <DemoChip>Accept</DemoChip>
        </div>

        {/* Copy */}
        <div style={{ padding: `${space[3]} ${space[4]} 0` }}>
          <p style={{ ...roboto, margin: 0, fontSize: font.size.base, lineHeight: "22px", color: TEXT_PRIMARY }}>
            Remove the last scanned segment, and bring it back if you need it.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end" style={{ gap: space[2], padding: space[4] }}>
          <button
            type="button"
            onClick={onDismiss}
            className="transition-colors"
            style={{
              ...roboto,
              minHeight: 34,
              padding: `0 ${space[4]}`,
              borderRadius: radius.md,
              border: "none",
              background: color.primary,
              color: color.textOnPrimary,
              fontSize: font.size.xs,
              fontWeight: font.weight.medium,
              cursor: "pointer",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = color.primaryHover)}
            onMouseLeave={e => (e.currentTarget.style.background = color.primary)}
          >
            Got it
          </button>
        </div>
      </div>
    </motion.div>
  );
}

const TOOLTIP_DURATION_MS = 5000;
const TOOLTIP_BG = "#262626";

/** Dark tooltip (Figma "01 Tooltip") anchored above the info button, caret pointing down */
function UndoTipTooltip({ anchor, onDismiss }: { anchor: { x: number; y: number; wrapperLeft: number }; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, TOOLTIP_DURATION_MS);
    return () => clearTimeout(t);
  }, [onDismiss]);

  // Clamp so the tooltip never overflows the viewport horizontally.
  const TOOLTIP_MAX_W = 320;
  const SCREEN_PAD = 8;
  const screenCenterX = anchor.wrapperLeft + anchor.x;
  const clampedScreenCenterX = Math.max(
    TOOLTIP_MAX_W / 2 + SCREEN_PAD,
    Math.min(window.innerWidth - TOOLTIP_MAX_W / 2 - SCREEN_PAD, screenCenterX)
  );
  const leftPos = clampedScreenCenterX - anchor.wrapperLeft;

  return (
    <div className="absolute z-10" style={{ left: leftPos, top: anchor.y - 4, transform: "translate(-50%, -100%)" }}>
    <motion.div
      role="tooltip"
      onClick={onDismiss}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.15, ease: [0, 0, 0.2, 1] }}
      className="flex flex-col items-center cursor-pointer"
      style={{ maxWidth: 320 }}
    >
      <div
        className="flex items-start justify-center"
        style={{ padding: space[2], gap: space[2], minWidth: 44, maxWidth: 320, width: "max-content", background: TOOLTIP_BG, borderRadius: radius.md }}
      >
        <p style={{ ...roboto, margin: 0, minWidth: 28, maxWidth: 288, fontSize: 16, lineHeight: "24px", fontWeight: font.weight.regular, color: "#FFFFFF" }}>
          Undo removes the last scanned segment, Redo brings it back, and Accept keeps your changes.
        </p>
      </div>
      {/* Caret 8×4 */}
      <div style={{ width: 0, height: 0, borderLeft: "4px solid transparent", borderRight: "4px solid transparent", borderTop: `4px solid ${TOOLTIP_BG}` }} />
    </motion.div>
    </div>
  );
}

/** Instruction card — Figma "File onboarding · Faithful" style */
function UndoInstructionCard({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
      className="absolute bg-white flex flex-col"
      style={{
        bottom: "calc(100% + 12px)",
        left: 0,
        width: 360,
        borderRadius: 8,
        boxShadow: "0px 4px 18px 0px rgba(0,0,0,0.14)",
        padding: 16,
        gap: 16,
      }}
    >
      {/* Same demo video as the Video tip (video/undo-demo), looping without controls */}
      <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: 8, overflow: "hidden", background: DEMO_VIDEO_BG }}>
        <video
          src={undoDemoVideo}
          autoPlay
          muted
          loop
          playsInline
          style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>

      {/* Message */}
      <div className="flex flex-col" style={{ gap: 8 }}>
        <p style={{ ...roboto, margin: 0, fontSize: 20, fontWeight: 500, lineHeight: "28px", color: TEXT_PRIMARY }}>
          Undo your last scan
        </p>
        <p style={{ ...roboto, margin: 0, fontSize: 16, fontWeight: 400, lineHeight: "24px", color: "rgba(0,0,0,0.63)" }}>
          Remove the last scanned segment, and bring it back with Redo if you need it.
        </p>
      </div>

      {/* Action */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center transition-colors hover:bg-black/5"
          style={{
            ...roboto,
            minWidth: 100,
            height: 48,
            padding: "12px 16px",
            borderRadius: 8,
            border: "2px solid rgba(0,0,0,0.085)",
            background: "transparent",
            fontSize: 18,
            fontWeight: 400,
            lineHeight: "28px",
            color: TEXT_PRIMARY,
            cursor: "pointer",
          }}
        >
          Got it
        </button>
      </div>
    </motion.div>
  );
}

/** Video tutorial panel — appears above the Undo tool; drag it by the grabber */
function UndoVideoPanel({ onClose }: { onClose: () => void }) {
  const videoBoxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dragControls = useDragControls();
  // Ref (not state) so pointermove sees it right away; resume play after scrubbing if it was playing
  const scrubRef = useRef<{ wasPlaying: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const progress = duration ? (currentTime / duration) * 100 : 0;

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const seekTo = useCallback((clientX: number, track: HTMLElement) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = track.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    v.currentTime = pct * v.duration;
    setCurrentTime(v.currentTime);
  }, []);

  const endScrub = useCallback(() => {
    if (scrubRef.current?.wasPlaying) videoRef.current?.play().catch(() => {});
    scrubRef.current = null;
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else videoBoxRef.current?.requestFullscreen?.().catch(() => {});
  }, []);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;

  // Auto-play on mount. The demo is rendered for this frame (video/undo-demo), so it plays from the start.
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, []);

  const controlBtn = "shrink-0 flex items-center justify-center rounded-full transition-colors hover:bg-black/5";

  return (
    <motion.div
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
      className="absolute bg-white flex flex-col"
      style={{
        bottom: "calc(100% + 12px)",
        left: 0,
        width: 400,
        padding: `0 ${space[2]} ${space[2]}`,
        borderRadius: radius.lg,
        boxShadow: "0px 4px 24px 0px rgba(0,0,0,0.2), 0px 2px 6px 0px rgba(0,0,0,0.13)",
      }}
    >
      {/* Grabber — drag here to move the panel */}
      <div
        aria-label="Drag to move"
        title="Drag to move"
        onPointerDown={(e) => dragControls.start(e)}
        className="flex items-center justify-center self-stretch cursor-grab active:cursor-grabbing"
        style={{ height: 20, touchAction: "none" }}
      >
        <div style={{ width: 32, height: 4, borderRadius: radius.full, background: "rgba(0,0,0,0.12)" }} />
      </div>

      {/* Video — nothing drawn over it except the close button in the corner */}
      <div
        ref={videoBoxRef}
        className="relative overflow-hidden"
        style={{ aspectRatio: "16/9", borderRadius: radius.md, background: DEMO_VIDEO_BG }}
      >
        {/* Demo video: jaw model + Undo scan panel, Undo → Undo → Redo → Accept */}
        <video
          ref={videoRef}
          src={undoDemoVideo}
          muted
          loop
          playsInline
          onClick={togglePlay}
          onTimeUpdate={(e) => { if (!scrubRef.current) setCurrentTime(e.currentTarget.currentTime); }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 cursor-pointer"
          style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", background: DEMO_VIDEO_BG }}
        />
        <button
          type="button"
          aria-label="Close"
          title="Close"
          onClick={onClose}
          className="absolute flex items-center justify-center rounded-full transition-colors hover:bg-black/5"
          style={{ top: space[1], right: space[1], width: 32, height: 32 }}
        >
          <img src={imgClose} alt="" width={22} height={22} className="block" style={{ filter: "drop-shadow(0 0 2px rgba(255,255,255,0.9))" }} />
        </button>
      </div>

      {/* Timeline — below the video, drag the handle or click to jump */}
      <div
        role="slider"
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        className="relative flex items-center cursor-pointer"
        style={{ height: 20, marginTop: space[2], padding: `0 ${space[1]}`, touchAction: "none" }}
        onPointerDown={(e) => {
          const track = e.currentTarget.firstElementChild as HTMLElement;
          e.currentTarget.setPointerCapture(e.pointerId);
          const v = videoRef.current;
          scrubRef.current = { wasPlaying: !!v && !v.paused };
          v?.pause();
          seekTo(e.clientX, track);
        }}
        onPointerMove={(e) => { if (scrubRef.current) seekTo(e.clientX, e.currentTarget.firstElementChild as HTMLElement); }}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
      >
        <div className="relative w-full" style={{ height: 4, borderRadius: radius.full, background: "rgba(0,0,0,0.1)" }}>
          <div className="absolute left-0 top-0 h-full" style={{ width: `${progress}%`, borderRadius: radius.full, background: color.primary }} />
          <div
            className="absolute top-1/2"
            style={{ left: `${progress}%`, width: 14, height: 14, borderRadius: radius.full, background: color.primary, transform: "translate(-50%, -50%)", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center" style={{ gap: space[2] }}>
        <button type="button" aria-label={playing ? "Pause" : "Play"} title={playing ? "Pause" : "Play"} onClick={togglePlay} className={controlBtn} style={{ width: 32, height: 32 }}>
          {playing ? (
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none">
              <rect x="1.5" y="1" width="3" height="10" rx="1" fill={TEXT_PRIMARY} />
              <rect x="7.5" y="1" width="3" height="10" rx="1" fill={TEXT_PRIMARY} />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" style={{ marginLeft: 2 }}>
              <path d="M2 1.5L11 6L2 10.5V1.5Z" fill={TEXT_PRIMARY} />
            </svg>
          )}
        </button>
        <span style={{ ...roboto, flex: 1, fontSize: font.size.sm, color: "rgba(0,0,0,0.6)", fontVariantNumeric: "tabular-nums" }}>
          {fmt(currentTime)} / {fmt(duration)}
        </span>
        <button type="button" aria-label="Full screen" title="Full screen" onClick={toggleFullscreen} className={controlBtn} style={{ width: 32, height: 32 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={TEXT_PRIMARY} strokeWidth="1.6" strokeLinecap="round">
            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

/** Undo tool panel, scanner style (Figma node 60:441) */
export default function UndoToolScanner({ onUndo, onRedo, onAccept, onClose, canUndo, canRedo, explainer, onShowExplainer, infoPanelMode }: UndoToolScannerProps) {
  const hasHistory = canUndo || canRedo;
  const wrapRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLButtonElement>(null);
  const [infoAnchor, setInfoAnchor] = useState<{ x: number; y: number; wrapperLeft: number } | null>(null);
  const [internalPanelMode, setInternalPanelMode] = useState<null | "video" | "instruction">(null);
  // Controlled mode: infoPanelMode is the tip style picked in Undo tips (Video / Instruction card).
  // Closing hides it without changing that choice; the info button brings it back.
  const isControlled = infoPanelMode !== undefined;
  const [tipHidden, setTipHidden] = useState(false);
  useEffect(() => setTipHidden(false), [infoPanelMode]);
  const panelMode = isControlled ? (tipHidden ? null : infoPanelMode) : internalPanelMode;
  const closePanel = () => (isControlled ? setTipHidden(true) : setInternalPanelMode(null));
  // A Video / Instruction card tip replaces the coach card and tooltip
  const activeExplainer = isControlled && infoPanelMode ? undefined : explainer;
  const handleInfoClick = () => {
    if (isControlled && infoPanelMode) { setTipHidden((h) => !h); return; }
    if (onShowExplainer) {
      if (explainer) explainer.onDismiss();
      else onShowExplainer();
      return;
    }
    setInternalPanelMode((m) => (m === null ? "video" : m === "video" ? "instruction" : null));
  };
  const showTooltip = activeExplainer?.variant === "tooltip";
  useLayoutEffect(() => {
    if (!showTooltip || !wrapRef.current || !infoRef.current) return;
    const w = wrapRef.current.getBoundingClientRect(), b = infoRef.current.getBoundingClientRect();
    setInfoAnchor({ x: b.left - w.left + b.width / 2, y: b.top - w.top, wrapperLeft: w.left });
  }, [showTooltip]);

  return (
    <div ref={wrapRef} className="relative">
    <AnimatePresence>
      {activeExplainer?.variant === "coach" && <UndoExplainer key="undo-explainer" placement={activeExplainer.placement} onDismiss={activeExplainer.onDismiss} />}
      {showTooltip && infoAnchor && activeExplainer && <UndoTipTooltip key="undo-tip-tooltip" anchor={infoAnchor} onDismiss={activeExplainer.onDismiss} />}
      {panelMode === "video" && <UndoVideoPanel key="undo-video" onClose={closePanel} />}
      {panelMode === "instruction" && <UndoInstructionCard key="undo-instruction" onClose={closePanel} />}
    </AnimatePresence>
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
      className="flex flex-col overflow-hidden bg-white"
      style={{
        borderRadius: radius.lg,
        boxShadow: "0px 4px 24px 0px rgba(0,0,0,0.2), 0px 2px 6px 0px rgba(0,0,0,0.13)",
      }}
    >
      {/* Headline */}
      <div className="flex items-center w-full" style={{ gap: space[4], padding: space[4], borderBottom: `1px solid ${HEADER_DIVIDER}` }}>
        <div className="flex flex-1 min-w-0 items-center" style={{ gap: space[1] }}>
          <p
            className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
            style={{ ...roboto, margin: 0, fontSize: font.size.lg, fontWeight: font.weight.medium, lineHeight: "28px", color: TEXT_PRIMARY }}
          >
            Undo scan
          </p>
          <button
            ref={infoRef}
            type="button"
            aria-label="How Undo works"
            title="How Undo works"
            onClick={handleInfoClick}
            className="shrink-0 flex items-center justify-center rounded-full transition-colors hover:bg-black/5"
            style={{ width: 28, height: 28 }}
          >
            <InfoIcon />
          </button>
        </div>
        <button
          type="button"
          aria-label="Close"
          title="Close"
          onClick={onClose}
          className="shrink-0 flex items-center justify-center rounded-[4px] transition-colors hover:bg-black/5"
          style={{ padding: "2px 0" }}
        >
          <img src={imgClose} alt="" width={24} height={24} className="block" />
        </button>
      </div>

      {/* Body: undo · redo | accept */}
      <div className="flex items-center justify-center" style={{ width: 261, gap: space[1], padding: `${space[3]} ${space[4]}` }}>
        <IconButton label="Undo" onClick={onUndo}>
          <img src={imgUndo} alt="" width={24} height={24} className="block" />
        </IconButton>
        <IconButton label="Redo" onClick={onRedo}>
          {canRedo ? (
            // Redo is the undo glyph mirrored; the design only ships the redo glyph in its disabled state
            <img src={imgUndo} alt="" width={24} height={24} className="block" style={{ transform: "scaleX(-1)" }} />
          ) : (
            <img src={imgRedoDisabled} alt="" width={24} height={24} className="block" />
          )}
        </IconButton>
        <div className="self-stretch shrink-0" style={{ width: 1, background: BODY_DIVIDER }} />
        <div className="shrink-0" style={{ width: space[2] }} />
        <button
          type="button"
          onClick={onAccept}
          className="flex items-center justify-center shrink-0 transition-colors hover:bg-black/5 active:bg-black/10"
          style={{
            ...roboto,
            minWidth: 100,
            padding: space[4],
            borderRadius: radius.md,
            border: `2px solid ${BORDER_SUBTLE}`,
            background: "transparent",
            fontSize: font.size.lg,
            fontWeight: font.weight.regular,
            lineHeight: "28px",
            color: TEXT_PRIMARY,
          }}
        >
          Accept
        </button>
      </div>
    </motion.div>
    </div>
  );
}
