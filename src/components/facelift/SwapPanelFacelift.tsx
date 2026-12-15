import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { motion, useDragControls } from "motion/react";
import { Check } from "lucide-react";
import { color, font, radius, space } from "../../design-system/tokens";
import imgClose from "../../assets/undo-tool/close.svg";
import imgUndo from "../../assets/undo-tool/undo.svg";
import type { SavedScan } from "../scan-guidance/ScanGuidanceViewer";
import {
  allSlotsOf, canTransfer, dropOutline, sameSlot, ScanThumb, SlotIcon, slotId, slotPosition, useScanDrag,
  SWAP_LINE as LINE, SWAP_MUTED as MUTED, SWAP_TEXT as TEXT, type ScanSlot, type SwapLayer,
} from "./scanDrag";

/** Layers the case's bite takes its upper and lower from, and where the bite itself is */
export interface BiteSources {
  upper: string;
  lower: string;
  bite?: ScanSlot;
}

/** The same layer map in two containers: a popup with a draft, or a small panel that acts at once */
interface SwapPanelFaceliftProps {
  variant: "map" | "panel";
  /**
   * Popup: a row per layer, a column per layer, or a column per position (Upper / Lower / Bite).
   * In layer-columns and one-bite, scans are dragged, and tapped to choose one bite with its upper and lower;
   * one-bite shows a single bite, apart from the scans that can be moved.
   */
  layout?: "rows" | "layer-columns" | "position-columns" | "one-bite";
  layers: SwapLayer[];
  /** Additional bites in use on this case */
  biteOptions: string[];
  /** The position currently on screen */
  viewed: ScanSlot;
  scanAt: (slot: ScanSlot) => SavedScan | undefined;
  isScanning: boolean;
  /** The latest undo step is a swap */
  canUndo: boolean;
  onUndo: () => void;
  onTransfer: (from: ScanSlot, to: ScanSlot) => void;
  /** Apply a whole arrangement at once; `show` is the position to bring on screen */
  onArrange: (changes: { from: ScanSlot; to: ScanSlot }[], show: ScanSlot) => void;
  onClose: () => void;
  /** One bite: where the case's only bite is (when scanned), what was chosen last time, and Confirm */
  biteSlot?: ScanSlot;
  biteSources?: BiteSources | null;
  onConfirmBite?: (changes: { from: ScanSlot; to: ScanSlot }[], sources: BiteSources | null, show: ScanSlot) => void;
  /** Panel: can be dragged anywhere inside this element */
  boundsRef: RefObject<HTMLElement | null>;
  onPanelMoved: () => void;
  /** Panel: free height in its place */
  panelMaxHeight: number;
}

/** Panel: header + body padding, and the least height one layer row needs */
export const SWAP_PANEL_CHROME = 85;
export const SWAP_PANEL_ROW = 50;
const MIN_TILE = 100;
const MAX_TILE = 190;

export default function SwapPanelFacelift({
  variant, layout = "rows", layers, biteOptions, viewed, scanAt, isScanning, canUndo, onUndo, onTransfer, onArrange, onClose,
  boundsRef, onPanelMoved, panelMaxHeight, biteSlot, biteSources = null, onConfirmBite,
}: SwapPanelFaceliftProps) {
  const name = (slot: ScanSlot) => `${layers.find((l) => l.id === slot.tabId)?.label ?? ""} · ${slotPosition(slot)}`;
  const labelOf = (id: string | undefined) => layers.find((l) => l.id === id)?.label;
  const allSlots = layers.flatMap((l) => allSlotsOf(l, biteOptions));

  // ─── Popup: a draft of where every scan sits; nothing changes until Confirm ───
  const [draft, setDraft] = useState<Record<string, ScanSlot | null>>({});
  const [lastMoved, setLastMoved] = useState<ScanSlot | null>(null); // origin of the scan moved last
  const [selected, setSelected] = useState<ScanSlot | null>(null);   // tap a scan, then tap its place
  /** Which scan (by its saved position) sits here */
  const originAt = (slot: ScanSlot): ScanSlot | null =>
    slotId(slot) in draft ? draft[slotId(slot)] : scanAt(slot) ? slot : null;
  const contentAt = (slot: ScanSlot) => {
    const origin = originAt(slot);
    return origin ? scanAt(origin) : undefined;
  };
  const changes = allSlots.flatMap((to) => {
    const from = originAt(to);
    return from && !sameSlot(from, to) ? [{ from, to }] : [];
  });

  // ─── One bite, its upper and its lower: one choice for each ───
  const oneBite = variant === "map" && layout === "one-bite";
  const choosesBite = oneBite || (variant === "map" && layout === "layer-columns");
  const [picked, setPicked] = useState<Record<ScanSlot["jaw"], ScanSlot | null>>(() => {
    const first = (jaw: "upper" | "lower") => {
      const tabId = [biteSources?.[jaw], biteSlot?.tabId].find((id) => id && scanAt({ tabId: id, jaw }));
      return tabId ? { tabId, jaw } : null;
    };
    return { upper: first("upper"), lower: first("lower"), bite: biteSlot ?? null };
  });
  /** An empty place can't be chosen; the only scan there is to choose is chosen by itself */
  const chosenSlot = (jaw: ScanSlot["jaw"]) => {
    const scanned = allSlots.filter((slot) => slot.jaw === jaw && originAt(slot));
    return scanned.find((slot) => sameSlot(slot, picked[jaw])) ?? (scanned.length === 1 ? scanned[0] : null);
  };
  const chosenUpper = chosenSlot("upper");
  const chosenLower = chosenSlot("lower");
  const chosenBite = chosenSlot("bite");
  const chosenSources: BiteSources | null =
    chosenUpper && chosenLower ? { upper: chosenUpper.tabId, lower: chosenLower.tabId, ...(chosenBite ? { bite: chosenBite } : {}) } : null;

  const place = (from: ScanSlot, to: ScanSlot) => {
    setSelected(null);
    if (variant === "panel") { onTransfer(from, to); return; }
    const moving = originAt(from);
    const displaced = originAt(to);
    if (!moving) return;
    setDraft((d) => ({ ...d, [slotId(to)]: moving, [slotId(from)]: displaced }));
    setLastMoved(moving);
    // Between layers the choice stays with the scan; between upper and lower it stays with the place
    if (choosesBite && from.jaw === to.jaw) {
      const current = chosenSlot(from.jaw);
      if (sameSlot(current, from)) setPicked((p) => ({ ...p, [from.jaw]: to }));
      else if (sameSlot(current, to) && displaced) setPicked((p) => ({ ...p, [from.jaw]: from }));
    }
  };

  // ─── Sizes ────────────────────────────────────────────────────────────────
  // Additional bites show only where they hold a scan, or while a bite scan is being placed
  const restingSlots = (layer: SwapLayer) => allSlotsOf(layer, biteOptions).filter((slot) => !slot.bite || originAt(slot));
  const linesOf = (list: SwapLayer[]) => Math.max(1, list.reduce((n, l) => n + Math.ceil(restingSlots(l).length / 3), 0));
  // Tiles shrink to fit the popup, down to a size where the scan is still readable
  const popupHeight = usePopupHeight();
  const lines = linesOf(layers);

  const { drag, startDrag, onTap, ghost } = useScanDrag({
    layers,
    disabled: isScanning,
    contentAt,
    onDrop: place,
  });
  const held = drag?.slot ?? selected;
  const visibleSlots = (layer: SwapLayer) => (held?.jaw === "bite" ? allSlotsOf(layer, biteOptions) : restingSlots(layer));

  // Popup sections: each has a heading and its tiles, side by side (rows) or one under the other (columns)
  const inColumns = layout !== "rows";
  const byPosition = layout === "position-columns" || layout === "one-bite";
  const sectionsOf = (slotsOf: (layer: SwapLayer) => ScanSlot[]): { id: string; label: string; icon?: ScanSlot; slots: ScanSlot[] }[] =>
    byPosition
      ? (oneBite ? (["upper", "lower"] as const) : (["upper", "lower", "bite"] as const))
          .map((jaw) => ({
            id: jaw,
            label: slotPosition({ tabId: "", jaw }),
            icon: { tabId: "", jaw },
            slots: layers.flatMap(slotsOf).filter((slot) => slot.jaw === jaw),
          }))
          .filter((section) => section.slots.length > 0)
      : layers.map((layer) => ({ id: layer.id, label: layer.label, slots: slotsOf(layer) }));
  const columnLines = Math.max(1, ...sectionsOf(restingSlots).map((section) => section.slots.length));
  const fitTile = inColumns
    ? (popupHeight - 190 - 48 - columnLines * 8) / columnLines
    : (popupHeight - 190 - layers.length * 48 - lines * 8) / lines;
  const tileHeight = Math.max(MIN_TILE, Math.min(MAX_TILE, Math.floor(fitTile)));
  const sections = sectionsOf(visibleSlots);
  const popupWidth = inColumns && !(choosesBite && !oneBite) ? Math.min(880, Math.max(480, 48 + (sections.length + (oneBite ? 1 : 0)) * 272)) : 880;

  const renderSlot = (slot: ScanSlot, height: number) => {
    const small = variant === "panel";
    const layerLabel = !small && byPosition ? layers.find((l) => l.id === slot.tabId)?.label : null;
    // Where the heading doesn't say which position a scan sits in, its icon does
    const showIcon = !!slot.bite || (!small && layout === "layer-columns");
    const origin = originAt(slot);
    const isHeld = sameSlot(slot, held);
    const canReceive = !!held && canTransfer(held, slot, layers);
    const isOver = !!drag?.valid && sameSlot(slot, drag.over);
    const movedFrom = origin && !sameSlot(origin, slot) ? name(origin) : null;
    const isChosen = choosesBite && !!origin && sameSlot(chosenSlot(slot.jaw), slot);
    return (
      <button
        key={slotId(slot)}
        type="button"
        data-swap-slot={JSON.stringify(slot)}
        aria-label={`${name(slot)}, ${movedFrom ? `scan from ${movedFrom}` : origin ? "scan" : "empty"}`}
        title={slotPosition(slot)}
        {...(oneBite ? { role: "radio", "aria-checked": isChosen } : { "aria-pressed": choosesBite ? isChosen : isHeld })}
        onPointerDown={origin ? startDrag(slot) : undefined}
        onClick={onTap(() => {
          if (choosesBite) {
            if (origin && !isScanning) setPicked((p) => ({ ...p, [slot.jaw]: slot }));
            return;
          }
          if (selected && canReceive && !isScanning) place(selected, slot);
          else setSelected(origin && !isHeld ? slot : null);
        })}
        className={`relative min-w-0 rounded-[8px] p-[4px] flex ${small ? "gap-[2px]" : "flex-col"} items-center justify-center select-none transition-opacity ${origin ? "cursor-grab" : ""}`}
        style={{
          height,
          background: origin ? (small ? "#f4f4f4" : "white") : undefined,
          touchAction: origin ? "none" : undefined,
          border: isOver || isHeld ? dropOutline : isChosen ? `2px solid ${color.primary}` : origin ? "2px solid transparent" : `2px dashed ${LINE}`,
          opacity: drag && isHeld ? 0.35 : held && !isHeld && !canReceive ? 0.35 : 1,
        }}
      >
        {origin && <ScanThumb scan={scanAt(origin)} className={small ? "!shrink flex-1 min-w-0 h-full" : "w-full flex-1 min-h-0"} />}
        {/* The icon holds an empty place. Additional bites keep it: they have no fixed column to be told by. */}
        {!origin && (!layerLabel || slot.bite) && <SlotIcon slot={slot} width={small ? 20 : 36} faint />}
        {origin && showIcon && (
          <span className={`absolute ${choosesBite ? "right-[8px] top-[8px]" : slot.bite ? "left-[4px] top-[4px]" : "left-[8px] top-[8px]"}`}>
            <SlotIcon slot={slot} width={small ? 16 : slot.bite ? 28 : 20} />
          </span>
        )}
        {choosesBite && origin && (
          <span
            className="absolute left-[8px] top-[8px] w-[20px] h-[20px] rounded-full flex items-center justify-center"
            style={{ background: isChosen ? color.primary : "white", border: `1px solid ${color.primary}` }}
            aria-hidden="true"
          >
            {isChosen && <Check size={14} color="white" strokeWidth={3} />}
          </span>
        )}
        {layerLabel && <span className="shrink-0 max-w-full truncate text-[14px] leading-[18px]" style={{ color: origin ? TEXT : MUTED }}>{layerLabel}</span>}
        {movedFrom && origin && (
          <span className="shrink-0 max-w-full flex items-center gap-[4px] text-[12px] leading-[14px]" style={{ color: MUTED }}>
            <span className="truncate">from {layers.find((l) => l.id === origin.tabId)?.label}</span> <SlotIcon slot={origin} width={12} />
          </span>
        )}
      </button>
    );
  };

  // ─── Panel — same design as the Undo scan panel (UndoToolScanner). Each drop takes effect at once. ───
  const panelDrag = useDragControls();
  if (variant === "panel") {
    const rowHeight = Math.max(44, Math.min(96, Math.floor((panelMaxHeight - SWAP_PANEL_CHROME - (lines - 1) * 6) / lines)));
    return (
      <motion.section
        aria-label="Swap scans"
        drag
        dragListener={false}
        dragControls={panelDrag}
        dragConstraints={boundsRef as RefObject<Element>}
        dragMomentum={false}
        dragElastic={0}
        onDragEnd={onPanelMoved}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
        className="flex flex-col overflow-hidden bg-white"
        style={{
          fontFamily: "Roboto, sans-serif",
          color: TEXT,
          maxHeight: panelMaxHeight,
          borderRadius: radius.lg,
          boxShadow: "0px 4px 24px 0px rgba(0,0,0,0.2), 0px 2px 6px 0px rgba(0,0,0,0.13)",
        }}
      >
        <div
          onPointerDown={(e) => panelDrag.start(e)}
          title="Drag to move the panel"
          className="shrink-0 flex items-center cursor-grab active:cursor-grabbing select-none"
          style={{ gap: space[4], padding: space[4], borderBottom: "1px solid #e6e6e6", touchAction: "none" }}
        >
          <p className="flex-1 min-w-0 truncate" style={{ margin: 0, fontSize: font.size.lg, fontWeight: font.weight.medium, lineHeight: "28px" }}>Swap scans</p>
          {canUndo && (
            <button
              type="button"
              aria-label="Undo"
              title="Undo"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onUndo}
              className="shrink-0 w-[44px] h-[44px] -my-[8px] flex items-center justify-center rounded-[8px] hover:bg-black/5 transition-colors"
            >
              <img src={imgUndo} alt="" width={24} height={24} className="block" />
            </button>
          )}
          <button
            type="button"
            aria-label="Close"
            title="Close"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            className="shrink-0 flex items-center justify-center rounded-[4px] transition-colors hover:bg-black/5"
            style={{ padding: "2px 0" }}
          >
            <img src={imgClose} alt="" width={24} height={24} className="block" />
          </button>
        </div>
        <div className="flex min-h-0" style={{ padding: `${space[3]} ${space[4]}` }}>
          <div data-swap-scroll="" className="w-[310px] flex flex-col gap-[6px] overflow-y-auto min-h-0">
            {layers.map((layer) => (
              <div key={layer.id} className="shrink-0 flex items-center gap-[6px]">
                <span className="w-[76px] shrink-0 text-[14px] leading-[18px] line-clamp-2" style={{ fontWeight: layer.id === viewed.tabId ? 500 : 400 }} title={layer.label}>{layer.label}</span>
                <div className="flex-1 min-w-0 grid grid-cols-3 gap-[6px]">
                  {visibleSlots(layer).map((slot) => renderSlot(slot, rowHeight))}
                </div>
              </div>
            ))}
          </div>
        </div>
        {ghost}
      </motion.section>
    );
  }

  // ─── Popup — one section per layer or per position, always open ─────────────────────────────────────────
  const confirmReady = !isScanning && (changes.length > 0 || (choosesBite && !!chosenSources));
  const confirm = () => {
    const lastMove = changes.find((c) => sameSlot(c.from, lastMoved)) ?? changes[0];
    if (choosesBite) onConfirmBite?.(changes, chosenSources, chosenSources?.bite ?? lastMove?.to ?? viewed);
    else onArrange(changes, lastMove.to);
  };
  const hint = !allSlots.some((slot) => scanAt(slot)) ? "No scans yet."
    : oneBite ? "Drag a scan to where it belongs. Tap the upper and the lower of the bite."
    : choosesBite ? "Drag a scan to where it belongs. Tap one bite, and its upper and lower."
    : "Drag a scan to where it belongs.";
  return (
    <PopupShell
      title="Swap scans"
      hint={hint}
      width={popupWidth}
      maxHeight={popupHeight}
      columns={inColumns ? sections.length + (oneBite ? 1 : 0) : 0}
      confirmReady={confirmReady}
      onConfirm={confirm}
      onClose={onClose}
      extra={ghost}
      summary={choosesBite && !oneBite && (["bite", "upper", "lower"] as const).map((jaw) => {
        const slot = chosenSlot(jaw);
        return (
          <span key={jaw} className="min-w-0 flex items-center gap-[8px] text-[16px] leading-[24px]" style={{ color: slot ? TEXT : MUTED }}>
            <SlotIcon slot={{ tabId: "", jaw }} width={jaw === "bite" ? 14 : 18} />
            <span className="truncate">{labelOf(slot?.tabId) ?? (jaw === "bite" ? "No bite" : `Choose ${jaw}`)}</span>
          </span>
        );
      })}
    >
      {sections.map((section) => (
        <PopupSection key={section.id} label={section.label} icon={section.icon}>
          <div
            {...(oneBite ? { role: "radiogroup", "aria-label": `${section.label} of the bite` } : {})}
            className={`grid gap-[8px] px-[8px] pb-[8px] ${inColumns ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {section.slots.map((slot) => renderSlot(slot, tileHeight))}
          </div>
        </PopupSection>
      ))}
      {oneBite && <BiteSection scan={biteSlot && scanAt(biteSlot)} upper={labelOf(chosenUpper?.tabId)} lower={labelOf(chosenLower?.tabId)} />}
    </PopupShell>
  );
}

/** The only bite, with the layers its upper and lower come from */
function BiteSection({ scan, upper, lower }: { scan?: SavedScan; upper?: string; lower?: string }) {
  const bite: ScanSlot = { tabId: "", jaw: "bite" };
  return (
    <PopupSection label={slotPosition(bite)} icon={bite}>
      <div className="flex-1 min-h-0 mx-[8px] mb-[8px] p-[8px] rounded-[8px] bg-white flex flex-col gap-[8px]">
        <div className="flex-1 min-h-0 relative flex items-center justify-center">
          {scan ? (
            <ScanThumb scan={scan} className="absolute inset-0" />
          ) : (
            <span className="flex flex-col items-center gap-[12px] text-[14px]" style={{ color: MUTED }}>
              <SlotIcon slot={bite} width={36} faint />
              Not scanned yet
            </span>
          )}
        </div>
        {([["upper", upper], ["lower", lower]] as const).map(([jaw, label]) => (
          <span key={jaw} className="shrink-0 h-[24px] px-[4px] flex items-center gap-[8px] text-[16px]" style={{ color: label ? TEXT : MUTED }}>
            <SlotIcon slot={{ tabId: "", jaw }} width={18} />
            <span className="truncate">{label ?? `Choose ${jaw}`}</span>
          </span>
        ))}
      </div>
    </PopupSection>
  );
}

// ─── Popup pieces ──────────────────────────────────────────────────────────
/** The popup never takes the whole screen */
function usePopupHeight() {
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
  useEffect(() => {
    const update = () => setViewportHeight(window.innerHeight);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return Math.round(viewportHeight * 0.78);
}

function PopupSection({ label, icon, children }: { label: string; icon?: ScanSlot; children: ReactNode }) {
  return (
    <div className="shrink-0 min-w-0 flex flex-col rounded-[12px] bg-[#f4f4f4]">
      <h3 className="shrink-0 h-[40px] px-[16px] flex items-center gap-[8px] text-[16px]" style={{ fontWeight: 500 }}>
        {icon && <SlotIcon slot={icon} width={icon.jaw === "bite" ? 14 : 18} />}
        <span className="truncate" title={label}>{label}</span>
      </h3>
      {children}
    </div>
  );
}

interface PopupShellProps {
  title: string;
  hint: string;
  width: number;
  maxHeight: number;
  /** Sections side by side; 0 stacks them */
  columns: number;
  confirmReady: boolean;
  onConfirm: () => void;
  onClose: () => void;
  extra?: ReactNode;
  /** Shown beside the buttons */
  summary?: ReactNode;
  children: ReactNode;
}

function PopupShell({ title, hint, width, maxHeight, columns, confirmReady, onConfirm, onClose, extra, summary, children }: PopupShellProps) {
  return createPortal(
    <div className="fixed inset-0 z-[99999] bg-black/50 flex items-center justify-center p-[8px]">
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.15, ease: [0, 0, 0.2, 1] }}
        className="max-w-full flex flex-col bg-white rounded-[16px] shadow-[0_2px_12px_rgba(0,0,0,0.125)]"
        style={{ width, maxHeight, fontFamily: "Roboto, sans-serif", color: TEXT }}
      >
        <div className="px-[24px] pt-[20px] pb-[16px]">
          <h2 style={{ fontSize: 20, lineHeight: "32px", fontWeight: 500 }}>{title}</h2>
          <p className="text-[18px] leading-[28px]" style={{ color: MUTED }}>{hint}</p>
        </div>

        <div
          data-swap-scroll=""
          className={`px-[24px] gap-[8px] overflow-y-auto min-h-0 ${columns ? "grid" : "flex flex-col"}`}
          style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
        >
          {children}
        </div>

        <div className="flex items-center justify-end gap-[8px] px-[24px] pt-[16px] pb-[24px]">
          {summary && <div className="flex-1 min-w-0 flex gap-[24px]">{summary}</div>}
          <button type="button" onClick={onClose} className="h-[60px] min-w-[120px] px-[16px] rounded-[8px] border-2 bg-white text-[18px] leading-[28px] hover:bg-[#f4f4f4] transition-colors" style={{ borderColor: LINE }}>Cancel</button>
          <button
            type="button"
            disabled={!confirmReady}
            onClick={onConfirm}
            className={`h-[60px] min-w-[120px] px-[16px] rounded-[8px] text-[18px] leading-[28px] text-white transition ${confirmReady ? "hover:brightness-95 active:brightness-90" : "opacity-40 cursor-not-allowed"}`}
            style={{ background: color.primary }}
          >
            Confirm
          </button>
        </div>
      </motion.section>
      {extra}
    </div>,
    document.body
  );
}
