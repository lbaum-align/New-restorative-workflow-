import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import type { SavedScan } from "../scan-guidance/ScanGuidanceViewer";
import { getScanThumbnail } from "../scan-guidance/scanThumbnail";
import ScanPreview from "./ScanPreview";
import { getBiteIcon } from "../BiteToolbarContainer";

export type ScanJaw = "upper" | "lower" | "bite";

/** One position that can hold a scan: a layer (tab) plus a jaw, or one of the layer's additional bites */
export interface ScanSlot {
  tabId: string;
  jaw: ScanJaw;
  bite?: string;
}

export interface SwapLayer {
  id: string;
  label: string;
  /** Layers such as Denture copy hold no bite scan */
  acceptsBite: boolean;
}

export const SWAP_TEXT = "#121212";
export const SWAP_MUTED = "rgba(0,0,0,0.63)";
export const SWAP_LINE = "rgba(0,0,0,0.085)";

const JAW_LABEL: Record<ScanJaw, string> = { upper: "Upper", lower: "Lower", bite: "Bite" };
export const slotPosition = (slot: ScanSlot) => slot.bite ?? JAW_LABEL[slot.jaw];
export const slotId = (slot: ScanSlot) => `${slot.tabId}|${slot.jaw}|${slot.bite ?? ""}`;
export const sameSlot = (a: ScanSlot | null, b: ScanSlot | null) => !!a && !!b && slotId(a) === slotId(b);

/** Every position of a layer */
export const allSlotsOf = (layer: SwapLayer, biteOptions: string[]): ScanSlot[] => [
  { tabId: layer.id, jaw: "upper" },
  { tabId: layer.id, jaw: "lower" },
  ...(layer.acceptsBite
    ? [{ tabId: layer.id, jaw: "bite" as const }, ...biteOptions.map((bite) => ({ tabId: layer.id, jaw: "bite" as const, bite }))]
    : []),
];

/** Arch scans go to Upper/Lower of any layer; bite scans go to bite positions only. */
export function canTransfer(from: ScanSlot, to: ScanSlot, layers: SwapLayer[]) {
  const toLayer = layers.find((l) => l.id === to.tabId);
  const fromLayer = layers.find((l) => l.id === from.tabId);
  if (!toLayer || !fromLayer || sameSlot(from, to)) return false;
  if ((from.jaw === "bite") !== (to.jaw === "bite")) return false;
  return to.jaw !== "bite" || (toLayer.acceptsBite && fromLayer.acceptsBite);
}

/** Stable key for a scan, so it keeps its identity as it moves */
const scanIds = new WeakMap<SavedScan, string>();
let nextScanId = 0;
export const scanId = (scan: SavedScan) => {
  if (!scanIds.has(scan)) scanIds.set(scan, `scan-${nextScanId++}`);
  return scanIds.get(scan)!;
};

const ARCH_UPPER = "M2 14V10a8 8 0 0 1 16 0v4";
const ARCH_LOWER = "M2 0v4a8 8 0 0 0 16 0V0";

/**
 * A position as an icon instead of a word, laid out like the jaw selector: upper and lower are the same arch
 * facing each other, bite is the two stacked — always the same width. Additional bites use their toolbar icons.
 */
export function SlotIcon({ slot, width, faint = false }: { slot: ScanSlot; width: number; faint?: boolean }) {
  const opacity = faint ? 0.45 : 1;
  if (slot.bite) {
    return (
      <span className="shrink-0 flex items-center justify-center" style={{ width, height: width, opacity }} aria-hidden="true">
        <span style={{ transform: `scale(${width / 30})` }}>{getBiteIcon(slot.bite, "w-[36px] h-[36px]")}</span>
      </span>
    );
  }
  const height = slot.jaw === "bite" ? 32 : 14;
  return (
    <svg className="shrink-0 block" width={width} height={(width * height) / 20} viewBox={`0 0 20 ${height}`} fill="none" stroke="#8f8f8f" strokeWidth={2.4} style={{ opacity }} aria-hidden="true">
      {slot.jaw === "lower" ? (
        <path d={ARCH_LOWER} />
      ) : (
        <>
          <path d={ARCH_UPPER} />
          {slot.jaw === "bite" && <path d={ARCH_LOWER} transform="translate(0 18)" />}
        </>
      )}
    </svg>
  );
}

/** Picture of the scan itself, so the anatomy can be checked before and after a move */
export function ScanThumb({ scan, className }: { scan?: SavedScan; className: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    setSrc(null);
    if (scan) getScanThumbnail(scan).then((url) => { if (current) setSrc(url); }).catch(() => {});
    return () => { current = false; };
  }, [scan]);
  return (
    <span className={`block shrink-0 ${className}`} aria-hidden="true">
      {src && <img src={src} alt="" draggable={false} className="w-full h-full object-contain pointer-events-none select-none" />}
    </span>
  );
}

const DRAG_THRESHOLD = 8;      // px before a press becomes a drag, so taps stay taps
const LONG_PRESS = 450;        // ms held still before the 3D preview opens
const DROP_DISTANCE = 40;      // px the finger must travel before anything can be dropped
const EDGE = 44;               // px from a scroll edge that scrolls the list

export interface DragState {
  slot: ScanSlot;
  x: number;
  y: number;
  over: ScanSlot | null;
  valid: boolean;
}

interface UseScanDragOptions {
  layers: SwapLayer[];
  disabled: boolean;
  /** What is shown at a position (saved scan, or the popup's draft) */
  contentAt: (slot: ScanSlot) => SavedScan | undefined;
  onDrop: (from: ScanSlot, to: ScanSlot) => void;
  /** Show the dragged picture under the finger (for targets at the top of the screen) */
  ghostBelow?: boolean;
}

/**
 * Drag a scan with touch, pen or mouse; hold it still for a 3D preview. Targets mark themselves in the DOM:
 * data-swap-slot (a position), data-swap-group (a layer: keeps the jaw),
 * data-swap-scroll / data-swap-scroll-x (scroll while dragging near their edges).
 */
export function useScanDrag(options: UseScanDragOptions) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [preview, setPreview] = useState<{ slot: ScanSlot; anchor: DOMRect } | null>(null);
  const justDragged = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  // The pointer listeners outlive a render, so they read the latest options from here
  const live = useRef(options);
  live.current = options;

  /** A drag also ends in a click on the pressed element — ignore that one */
  const onTap = (fn: () => void) => () => { if (!justDragged.current) fn(); };

  const startDrag = (slot: ScanSlot) => (e: ReactPointerEvent) => {
    if (e.button !== 0 || live.current.disabled) return;
    const { pointerId, clientX: startX, clientY: startY } = e;
    let dragging = false;
    let armed = false; // targets may shift under a finger that has barely moved
    let previewed = false;
    const anchor = e.currentTarget.getBoundingClientRect();
    const pressedAt = e.timeStamp;
    let released = false;
    // Wait for a frame after the timer, so a release still in the queue counts first
    const pressTimer = setTimeout(() => requestAnimationFrame(() => {
      if (released || dragging) return;
      previewed = true;
      setPreview({ slot, anchor });
    }), LONG_PRESS);
    // Touch long-press would otherwise open the browser's own menu
    const noMenu = (ev: Event) => ev.preventDefault();
    window.addEventListener("contextmenu", noMenu);

    const scrollNearEdge = (x: number, y: number) => {
      const list = document.querySelector<HTMLElement>("[data-swap-scroll]");
      if (list) {
        const r = list.getBoundingClientRect();
        if (y < r.top + EDGE) list.scrollTop -= 16;
        else if (y > r.bottom - EDGE) list.scrollTop += 16;
      }
      const strip = document.querySelector<HTMLElement>("[data-swap-scroll-x]");
      if (strip) {
        const r = strip.getBoundingClientRect();
        if (x < r.left + EDGE) strip.scrollLeft -= 16;
        else if (x > r.right - EDGE) strip.scrollLeft += 16;
      }
    };
    const findTarget = (x: number, y: number): ScanSlot | null => {
      const el = document.elementFromPoint(x, y);
      const own = el?.closest<HTMLElement>("[data-swap-slot]");
      if (own) return JSON.parse(own.dataset.swapSlot!) as ScanSlot;
      const group = el?.closest<HTMLElement>("[data-swap-group]")?.dataset.swapGroup;
      return group ? { ...slot, tabId: group } : null;
    };
    const canDrop = (over: ScanSlot) => canTransfer(slot, over, live.current.layers);

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_THRESHOLD) return;
      if (!dragging) {
        dragging = true;
        clearTimeout(pressTimer);
        setPreview(null); // moving on from the preview picks the scan up
      }
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= DROP_DISTANCE) armed = true;
      scrollNearEdge(ev.clientX, ev.clientY);
      const over = armed ? findTarget(ev.clientX, ev.clientY) : null;
      setDrag({ slot, x: ev.clientX, y: ev.clientY, over, valid: !!over && canDrop(over) });
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const over = armed && ev.type === "pointerup" ? findTarget(ev.clientX, ev.clientY) : null;
      cleanup();
      // On a busy page the release can arrive late: go by when it really happened
      if (previewed && !dragging && ev.timeStamp - pressedAt < LONG_PRESS) {
        setPreview(null);
        return;
      }
      if (!dragging && !previewed) return;
      justDragged.current = true;
      setTimeout(() => { justDragged.current = false; }, 0);
      if (over && canDrop(over) && !live.current.disabled) live.current.onDrop(slot, over);
    };
    const cleanup = () => {
      released = true;
      clearTimeout(pressTimer);
      window.removeEventListener("contextmenu", noMenu);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      stop.current = null;
      setDrag(null);
    };
    stop.current?.();
    stop.current = cleanup;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const layerName = (slot: ScanSlot) => options.layers.find((l) => l.id === slot.tabId)?.label ?? "";
  const elsewhere = !!drag?.over && !sameSlot(drag.over, drag.slot);
  const previewScan = preview && options.contentAt(preview.slot);
  const previewNode = preview && previewScan && !drag && (
    <ScanPreview
      scan={previewScan}
      anchor={preview.anchor}
      onClose={() => setPreview(null)}
      title={<>{layerName(preview.slot)} <SlotIcon slot={preview.slot} width={16} /></>}
    />
  );
  const dragNode = drag && createPortal(
    <div
      className="fixed pointer-events-none flex flex-col items-center gap-[4px] px-[12px] py-[8px] rounded-[12px] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
      style={{
        left: drag.x,
        top: drag.y,
        transform: options.ghostBelow ? "translate(-50%, 36px)" : "translate(-50%, calc(-100% - 20px))",
        zIndex: 100001, // above the popup
        border: `1px solid ${SWAP_LINE}`,
        fontFamily: "Roboto, sans-serif",
      }}
    >
      <ScanThumb scan={options.contentAt(drag.slot)} className="w-[128px] h-[96px]" />
      <span className="flex items-center gap-[6px] text-[16px] leading-[22px] whitespace-nowrap" style={{ color: SWAP_TEXT, fontWeight: 500 }}>
        {drag.valid && drag.over ? (
          <>{options.contentAt(drag.over) ? "Swap with" : "Move to"} {layerName(drag.over)} <SlotIcon slot={drag.over} width={16} /></>
        ) : elsewhere ? (
          "Can't go here"
        ) : (
          <>{layerName(drag.slot)} <SlotIcon slot={drag.slot} width={16} /></>
        )}
      </span>
    </div>,
    document.body
  );

  return { drag, startDrag, onTap, ghost: <>{dragNode}{previewNode}</> };
}

/** Outline of a target under the finger */
export const dropOutline = `2px solid ${SWAP_TEXT}`;
