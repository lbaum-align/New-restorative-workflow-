import { useState, useRef, useEffect } from "react";
import { ArrowLeftRight, Plus, X, ChevronRight, ChevronDown, Check } from "lucide-react";
import { motion } from "motion/react";
import { color } from "../../design-system/tokens";
import imgUndo from "../../assets/undo-tool/undo.svg";
import type { SavedScan } from "../scan-guidance/ScanGuidanceViewer";
import {
  allSlotsOf, canTransfer, dropOutline, sameSlot, scanId, ScanThumb, SlotIcon, slotId, slotPosition, useScanDrag,
  SWAP_LINE, type ScanSlot, type SwapLayer,
} from "./scanDrag";
import { getBiteIcon } from "../BiteToolbarContainer";

interface Tab {
  id: string;
  label: string;
  type: "treatment" | "bite" | "pre-treatment" | "additional";
  hasScanned?: boolean;
  /** Empty layers can be removed with the X; a layer holding a scan cannot */
  removable?: boolean;
}

type AddTabType =
  | "Pre-treatment"
  | "Additional scan"
  | "Reference scan"
  | "Denture copy"
  | "Emergence profile"
  | "Treatment scan";

export interface TabScans {
  layers: SwapLayer[];
  biteOptions: string[];
  /** The position currently on screen */
  viewed: ScanSlot;
  scanAt: (slot: ScanSlot) => SavedScan | undefined;
  isScanning: boolean;
  onTransfer: (from: ScanSlot, to: ScanSlot) => void;
  onViewSlot: (slot: ScanSlot) => void;
  canUndo: boolean;
  onUndo: () => void;
}

interface TabsBarFaceliftProps {
  tabs: Tab[];
  activeTabId: string;
  setActiveTabId: (id: string) => void;
  onAddTab: (type: AddTabType) => void;
  onDeleteTab: (id: string) => void;
  workflow: "fixed-restorative" | "implant-based" | "dentures" | "crown";
  selectedBiteOptions: string[];
  onBiteOptionsChange: (options: string[]) => void;
  /** When set, every tab shows its scans and they can be dragged between tabs, like tabs in a browser */
  dragScans?: TabScans;
  /** When set, the bar carries the Swap button that turns dragging on and off */
  onToggleSwap?: () => void;
  /** Adding layers and bites is closed while scans are being swapped */
  isSwapping?: boolean;
  /** When set, the bar ends with a Swap button that opens the Swap popup */
  onOpenSwap?: () => void;
}

const MAX_TABS = 4;
const MAX_ADDITIONAL_SCANS = 2;

const BITE_OPTIONS: { key: string; label: string }[] = [
  { key: "Additional centric", label: "Additional Centric" },
  { key: "Left lateral", label: "Left lateral" },
  { key: "Right lateral", label: "Right lateral" },
  { key: "Protrusive", label: "Protrusive" },
  { key: "Retrusive", label: "Retrusive" },
];

const MENU_ITEM =
  "w-full h-[52px] flex items-center px-[12px] rounded-[8px] hover:bg-[#f4f4f4] transition-colors text-left text-[18px] text-[#121212] whitespace-nowrap";

/** Same availability rules as the legacy tabs menu (ChromeTabs). */
function getAddOptions(tabs: Tab[], workflow: TabsBarFaceliftProps["workflow"]): AddTabType[] {
  const additionalCount = tabs.filter((t) => t.type === "additional").length;
  const hasLabel = (label: string) => tabs.some((t) => t.label === label);
  const options: AddTabType[] = [];

  if (workflow === "dentures") {
    if (!hasLabel("Reference scan")) options.push("Reference scan");
    if (!hasLabel("Denture copy")) options.push("Denture copy");
    if (additionalCount < 1) options.push("Additional scan");
    return options;
  }

  if (!tabs.some((t) => t.type === "pre-treatment")) options.push("Pre-treatment");
  if (additionalCount < MAX_ADDITIONAL_SCANS && tabs.length < MAX_TABS) options.push("Additional scan");
  return options;
}

export default function TabsBarFacelift({
  tabs,
  activeTabId,
  setActiveTabId,
  onAddTab,
  onDeleteTab,
  workflow,
  selectedBiteOptions,
  onBiteOptionsChange,
  dragScans,
  onToggleSwap,
  isSwapping = false,
  onOpenSwap,
}: TabsBarFaceliftProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [bitesExpanded, setBitesExpanded] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const closeDropdown = () => {
    setShowDropdown(false);
    setBitesExpanded(false);
  };

  useEffect(() => {
    if (isSwapping) closeDropdown();
  }, [isSwapping]);

  useEffect(() => {
    if (!showDropdown) return;
    const close = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) closeDropdown();
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [showDropdown]);

  // ─── Scans inside the tabs ────────────────────────────────────────────────
  const { drag, startDrag, onTap, ghost } = useScanDrag({
    layers: dragScans?.layers ?? [],
    disabled: !dragScans || dragScans.isScanning,
    contentAt: (slot) => dragScans?.scanAt(slot),
    onDrop: (from, to) => dragScans?.onTransfer(from, to),
    ghostBelow: true, // the tabs are at the top of the screen
  });

  const renderScan = (layer: SwapLayer, slot: ScanSlot, scans: TabScans) => {
    const scan = scans.scanAt(slot);
    const isOver = !!drag?.valid && sameSlot(slot, drag.over);
    const accepts = !!drag && canTransfer(drag.slot, slot, scans.layers);
    if (!scan) {
      // Free positions open only in the tab under the finger, so the rest of the bar stays still
      if (!accepts || drag?.over?.tabId !== layer.id) return null;
      return (
        <span
          key={slotId(slot)}
          data-swap-slot={JSON.stringify(slot)}
          aria-label={`${layer.label} · ${slotPosition(slot)}, empty`}
          title={slotPosition(slot)}
          className="h-[44px] w-[56px] shrink-0 rounded-[8px] flex items-center justify-center"
          style={{ border: isOver ? dropOutline : `2px dashed ${SWAP_LINE}` }}
        >
          <SlotIcon slot={slot} width={18} faint={!isOver} />
        </span>
      );
    }
    const isViewed = sameSlot(slot, scans.viewed);
    return (
      <motion.button
        key={scanId(scan)}
        layout="position"
        transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
        type="button"
        data-swap-slot={JSON.stringify(slot)}
        aria-label={`${layer.label} · ${slotPosition(slot)}, scan`}
        aria-pressed={isViewed}
        title={slotPosition(slot)}
        onPointerDown={startDrag(slot)}
        onClick={onTap(() => scans.onViewSlot(slot))}
        className="h-[44px] shrink-0 pl-[4px] pr-[8px] rounded-[8px] flex items-center gap-[6px] select-none cursor-grab hover:bg-[#f4f4f4]"
        style={{
          touchAction: "none",
          background: isViewed ? "#f0f0f0" : undefined,
          outline: isOver ? dropOutline : undefined,
          opacity: drag && sameSlot(slot, drag.slot) ? 0.3 : drag && !accepts ? 0.4 : 1,
        }}
      >
        <ScanThumb scan={scan} className="w-[44px] h-[36px]" />
        <SlotIcon slot={slot} width={16} />
      </motion.button>
    );
  };

  const addOptions = getAddOptions(tabs, workflow);
  const showBites = workflow !== "dentures";
  const isAddClosed = isSwapping || (addOptions.length === 0 && !showBites);

  const toggleBite = (key: string) =>
    onBiteOptionsChange(
      selectedBiteOptions.includes(key)
        ? selectedBiteOptions.filter((o) => o !== key)
        : [...selectedBiteOptions, key]
    );

  return (
    <div className="bg-white border-b border-[rgba(0,0,0,0.09)]">
      <div className="flex items-stretch pr-[16px]">
        <div data-swap-scroll-x={dragScans ? "" : undefined} className={`flex items-stretch ${dragScans ? "min-w-0 overflow-x-auto" : ""}`}>
        {tabs.map((tab, i) => {
          const isActive = tab.id === activeTabId;
          const layer = dragScans?.layers.find((l) => l.id === tab.id);
          const isDropLayer = !!drag?.valid && drag.over?.tabId === tab.id;
          return (
            <div
              key={tab.id}
              data-swap-group={dragScans ? tab.id : undefined}
              className="h-[60px] flex items-stretch shrink-0"
              style={{
                borderLeft: i === 0 ? "none" : "1px solid rgba(0,0,0,0.085)",
                borderRight: "1px solid rgba(0,0,0,0.085)",
                borderBottom: isActive ? `2px solid ${color.primary}` : "none",
                marginBottom: isActive && !dragScans ? -1 : 0,
                background: isDropLayer ? "#f4f4f4" : "white",
              }}
            >
              <button
                onClick={() => setActiveTabId(tab.id)}
                className={`flex items-center justify-center focus:outline-none pl-[16px] ${tab.removable ? "pr-[8px]" : "pr-[16px]"}`}
              >
                <span
                  className="text-[18px] font-medium whitespace-nowrap"
                  style={{
                    fontFamily: "Roboto, sans-serif",
                    color: isActive ? "#121212" : "rgba(0,0,0,0.63)",
                  }}
                >
                  {tab.label}
                </span>
              </button>
              {dragScans && layer && (
                <span className="flex items-center gap-[4px] pr-[8px] empty:hidden">
                  {allSlotsOf(layer, dragScans.biteOptions).map((slot) => renderScan(layer, slot, dragScans))}
                </span>
              )}
              {tab.removable && (
                <button
                  onClick={() => onDeleteTab(tab.id)}
                  className="w-[32px] h-[32px] mr-[8px] self-center flex items-center justify-center rounded-[6px] hover:bg-[#f0f0f0] transition-colors"
                  title="Remove scan"
                  aria-label={`Remove ${tab.label}`}
                >
                  <X size={18} color="#5f6368" />
                </button>
              )}
            </div>
          );
        })}

        </div>
        {ghost}

        {/* Add tab button + dropdown */}
        <div className="relative ml-[8px] self-center shrink-0" ref={dropdownRef}>
          <button
            onClick={() => (showDropdown ? closeDropdown() : setShowDropdown(true))}
            disabled={isAddClosed}
            className={`w-[36px] h-[36px] flex items-center justify-center rounded-[6px] bg-white transition-colors ${isAddClosed ? "opacity-30 cursor-not-allowed" : "hover:bg-[#f0f0f0]"}`}
            style={{ border: "2px solid rgba(0,0,0,0.17)" }}
            title="Add scan"
            aria-haspopup="menu"
            aria-expanded={showDropdown}
          >
            <Plus size={20} color="#5f6368" />
          </button>

          {showDropdown && (
            <div
              role="menu"
              className="absolute top-full mt-[4px] left-0 bg-white rounded-[8px] z-[200] p-[4px] w-[280px] shadow-[0_2px_12px_rgba(0,0,0,0.13)]"
              style={{ border: "1px solid rgba(0,0,0,0.09)", fontFamily: "Roboto, sans-serif" }}
            >
              {addOptions.map((type) => (
                <button
                  key={type}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onAddTab(type);
                    closeDropdown();
                  }}
                  className={MENU_ITEM}
                >
                  {type}
                </button>
              ))}

              {showBites && (
                <>
                  {addOptions.length > 0 && (
                    <div className="h-px my-[4px] -mx-[4px] bg-[rgba(0,0,0,0.09)]" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={bitesExpanded}
                    onClick={() => setBitesExpanded((v) => !v)}
                    className={`${MENU_ITEM} justify-between`}
                  >
                    <span>Additional Bite</span>
                    {bitesExpanded ? <ChevronDown size={24} color="#5f6368" /> : <ChevronRight size={24} color="#5f6368" />}
                  </button>
                  {bitesExpanded &&
                    BITE_OPTIONS.map(({ key, label }) => {
                      const checked = selectedBiteOptions.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="menuitemcheckbox"
                          aria-checked={checked}
                          onClick={() => toggleBite(key)}
                          className={`${MENU_ITEM} gap-[8px]`}
                        >
                          <span
                            className="w-[20px] h-[20px] mx-[2px] shrink-0 rounded-[4px] flex items-center justify-center"
                            style={{
                              background: checked ? color.primary : "white",
                              border: `1px solid ${color.primary}`,
                            }}
                          >
                            {checked && <Check size={14} color="white" strokeWidth={3} />}
                          </span>
                          <span className="w-[40px] h-[40px] shrink-0 flex items-center justify-center">
                            {getBiteIcon(key, "w-[32px] h-[32px]")}
                          </span>
                          <span>{label}</span>
                        </button>
                      );
                    })}
                </>
              )}
            </div>
          )}
        </div>

        {onToggleSwap && (
          <button
            type="button"
            onClick={onToggleSwap}
            aria-label="Swap scans"
            aria-pressed={!!dragScans}
            title="Swap scans"
            className={`w-[36px] h-[36px] ml-[8px] self-center shrink-0 flex items-center justify-center rounded-[6px] transition-colors ${dragScans ? "" : "bg-white hover:bg-[#f0f0f0]"}`}
            style={{ border: "2px solid rgba(0,0,0,0.17)", background: dragScans ? "#8ADAFF" : undefined }}
          >
            <ArrowLeftRight size={20} color={dragScans ? "#121212" : "#5f6368"} />
          </button>
        )}
        {dragScans?.canUndo && (
          <button
            type="button"
            onClick={dragScans.onUndo}
            aria-label="Undo"
            title="Undo"
            className="w-[36px] h-[36px] ml-[8px] self-center shrink-0 flex items-center justify-center rounded-[6px] hover:bg-[#f0f0f0] transition-colors"
          >
            <img src={imgUndo} alt="" width={22} height={22} className="block" />
          </button>
        )}
        {onOpenSwap && (
          <button
            type="button"
            onClick={onOpenSwap}
            aria-label="Swap scans"
            title="Swap scans"
            aria-haspopup="dialog"
            className="w-[36px] h-[36px] ml-auto self-center shrink-0 flex items-center justify-center rounded-[6px] bg-white hover:bg-[#f0f0f0] transition-colors"
            style={{ border: "2px solid rgba(0,0,0,0.17)" }}
          >
            <ArrowLeftRight size={20} color="#5f6368" />
          </button>
        )}
      </div>
    </div>
  );
}
