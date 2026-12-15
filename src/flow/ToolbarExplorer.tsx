import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import JawModelScene from "../components/jaw-viewer/JawModelScene";
import {
  ArrowDownToLine, ArrowLeft, ArrowUpDown, Camera, ChevronDown, CircleDot, Crop, Download, Eraser, Layers, Lock,
  MoreHorizontal, PaintBucket, PenLine, Pin, PinOff, Ruler, ScanSearch, Search, SquarePen, SquareSplitHorizontal,
  StickyNote, TriangleAlert, X, Palette, ScanEye, Waves, Spline, Scissors, ChevronRight, ChevronUp, PanelLeftClose, MessageSquareWarning, Compass,
} from "lucide-react";
import { fl } from "../components/facelift/faceliftStyles";
import { JAW_VIEWS } from "../components/facelift/MultiLayerPanelFacelift";

/* ────────────────────────────────────────────────────────────────────────────
 * Toolbar explorer — five scalable toolbar concepts for a growing tool set.
 * Every option renders the same 22 tools and shares the active-tool state,
 * so they can be compared side by side on a touch-first scanner canvas.
 * ──────────────────────────────────────────────────────────────────────────── */

type Category = "View" | "Analyze" | "Edit" | "Capture";
const CATEGORIES: Category[] = ["View", "Analyze", "Edit", "Capture"];

interface Tool {
  id: string;
  label: string;
  category: Category;
  /** Outline glyph — every tool uses the same lucide outline style */
  Glyph: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  shortcut?: string;
}

const TOOLS: Tool[] = [
  { id: "color", label: "Scan color", category: "View", Glyph: Palette, shortcut: "C" },
  { id: "review", label: "Review Tool", category: "View", Glyph: ScanEye, shortcut: "R" },
  { id: "layers", label: "Compare layers", category: "View", Glyph: Layers },
  { id: "section", label: "Cross section", category: "View", Glyph: SquareSplitHorizontal },
  { id: "clip", label: "Clipping", category: "View", Glyph: Crop },
  { id: "occ", label: "Occlusogram", category: "Analyze", Glyph: Waves, shortcut: "O" },
  { id: "prepqc", label: "Prep QC", category: "Analyze", Glyph: ScanSearch, shortcut: "Q" },
  { id: "margin", label: "Margin Line", category: "Analyze", Glyph: Spline, shortcut: "M" },
  { id: "undercut", label: "Undercut", category: "Analyze", Glyph: TriangleAlert },
  { id: "insertion", label: "Insertion path", category: "Analyze", Glyph: ArrowDownToLine },
  { id: "measure", label: "Measure", category: "Analyze", Glyph: Ruler },
  { id: "contacts", label: "Bite contacts", category: "Analyze", Glyph: CircleDot },
  { id: "trim", label: "Trim", category: "Edit", Glyph: Scissors, shortcut: "T" },
  { id: "prepedit", label: "Prep edit", category: "Edit", Glyph: SquarePen },
  { id: "erase", label: "Erase", category: "Edit", Glyph: Eraser },
  { id: "lock", label: "Lock area", category: "Edit", Glyph: Lock },
  { id: "swap", label: "Swap scans", category: "Edit", Glyph: ArrowUpDown },
  { id: "fill", label: "Fill holes", category: "Edit", Glyph: PaintBucket },
  { id: "shot", label: "Screenshot", category: "Capture", Glyph: Camera },
  { id: "annotate", label: "Annotate", category: "Capture", Glyph: PenLine },
  { id: "note", label: "Note", category: "Capture", Glyph: StickyNote },
  { id: "export", label: "Export", category: "Capture", Glyph: Download },
];
/** Scan-page view tools used only by option 14 (not part of the shared 22) */
const SCAN_VIEW_TOOLS: Tool[] = [
  { id: "color", label: "Scan color", category: "View", Glyph: Palette },
  { id: "feedback", label: "Feedback", category: "View", Glyph: MessageSquareWarning },
  { id: "guidance", label: "Scan guidance", category: "View", Glyph: Compass },
  { id: "occ", label: "Occlusogram", category: "Analyze", Glyph: Waves },
];
const toolById = (id: string) => TOOLS.find((t) => t.id === id) ?? SCAN_VIEW_TOOLS.find((t) => t.id === id)!;

const ACTIVE_BG = "#8adaff";
const CARD_SHADOW = "0 6px 20px rgba(0,0,0,0.15)";

/* ── Shared building blocks ── */

function ToolIcon({ tool, size = 48 }: { tool: Tool; size?: number }) {
  const G = tool.Glyph;
  return (
    <span className="flex items-center justify-center" style={{ width: size, height: size }}>
      <G size={Math.round(size * 0.6)} strokeWidth={1.5} color={fl.textPrimary} />
    </span>
  );
}

function ToolTile({
  tool,
  active,
  onClick,
  showLabel = true,
  width = 108,
  badge,
}: {
  tool: Tool;
  active: boolean;
  onClick: () => void;
  showLabel?: boolean;
  width?: number;
  badge?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={tool.label}
      aria-pressed={active}
      className="group relative flex flex-col items-center gap-[4px] shrink-0 cursor-pointer"
      style={{ width: showLabel ? width : 60 }}
    >
      <span
        className="relative flex items-center justify-center size-[60px] rounded-[8px] group-hover:bg-[#f4f4f4]"
        style={active ? { background: ACTIVE_BG } : undefined}
      >
        <ToolIcon tool={tool} />
        {badge}
      </span>
      {showLabel && (
        <span
          className="max-w-full truncate px-[2px]"
          style={{ fontFamily: fl.font, fontSize: 14, lineHeight: "20px", color: active ? fl.focus : fl.textPrimary }}
        >
          {tool.label}
        </span>
      )}
    </button>
  );
}

function Card({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`bg-white rounded-[8px] ${className}`} style={{ boxShadow: CARD_SHADOW, ...style }}>
      {children}
    </div>
  );
}

/** Close a popover on outside pointer-down */
function useOutside(ref: React.RefObject<HTMLElement>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("pointerdown", h);
    return () => window.removeEventListener("pointerdown", h);
  }, [open, onClose, ref]);
}

interface OptionProps {
  active: string | null;
  onSelect: (id: string) => void;
  /** Jaw shown on the model: 0 upper, 1 lower, 2 bite (same as JawModelScene.selectedView) */
  jaw?: number;
  onJaw?: (v: number) => void;
  /** Separate selection for a view toolbar (option 14), independent of `active` */
  viewActive?: string | null;
  onViewSelect?: (id: string) => void;
}

/* ── Option 1 — Priority+ "More", with drag ──
 * Pointer-based drag (works for touch and mouse):
 *   • drag a bar tool sideways to reorder
 *   • drag a tool from the More sheet onto the bar to pin it at that spot
 *   • drag a bar tool off the bar to unpin it (it goes back to More)
 * A ghost follows the pointer and a blue line marks the drop position. */
interface DragState {
  id: string;
  from: "bar" | "sheet";
  x: number;
  y: number;
  over: number | null; // insertion index on the bar, null = not over the bar
}

const MAX_PINNED = 7;

function PriorityMoreToolbar({
  active,
  onSelect,
  vertical = false,
  tools = TOOLS,
  initialPinned = ["color", "review", "occ", "prepqc", "margin", "trim"],
  maxPinned = MAX_PINNED,
}: OptionProps & { vertical?: boolean; tools?: Tool[]; initialPinned?: string[]; maxPinned?: number }) {
  const MAX_PINNED = maxPinned;
  const [pinned, setPinned] = useState<string[]>(initialPinned);
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: string; from: "bar" | "sheet"; x: number; y: number; started: boolean } | null>(null);
  const suppressClick = useRef(false);
  useOutside(ref, open && !drag, () => setOpen(false));

  // An active tool that is not pinned borrows the last slot, so the selection is always visible
  const barIds = drag
    ? pinned.filter((id) => id !== drag.id)
    : active && !pinned.includes(active)
      ? [...pinned.slice(0, -1), active]
      : pinned;

  const hitTest = (x: number, y: number): number | null => {
    const bar = barRef.current;
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    const [padX, padY] = vertical ? [32, 24] : [24, 32];
    if (x < r.left - padX || x > r.right + padX || y < r.top - padY || y > r.bottom + padY) return null;
    const slots = [...bar.querySelectorAll<HTMLElement>("[data-slot]")];
    for (let i = 0; i < slots.length; i++) {
      const sr = slots[i].getBoundingClientRect();
      if (vertical ? y < sr.top + sr.height / 2 : x < sr.left + sr.width / 2) return i;
    }
    return slots.length;
  };

  const drop = (id: string, from: "bar" | "sheet", over: number | null) => {
    setPinned((p) => {
      const rest = p.filter((x) => x !== id);
      if (over === null) {
        // Dragged off the bar → unpin (keep at least one tool)
        return from === "bar" && rest.length >= 1 ? rest : p;
      }
      const next = [...rest];
      next.splice(Math.min(over, next.length), 0, id);
      // Bar full: push out the last tool that is not the one just dropped
      while (next.length > MAX_PINNED) {
        const k = next.length - 1 - [...next].reverse().findIndex((x) => x !== id);
        next.splice(k, 1);
      }
      return next;
    });
  };

  const beginPress = (e: React.PointerEvent, id: string, from: "bar" | "sheet") => {
    if (e.button !== 0) return;
    press.current = { id, from, x: e.clientX, y: e.clientY, started: false };
    const move = (ev: PointerEvent) => {
      const s = press.current;
      if (!s) return;
      if (!s.started) {
        if (Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 8) return;
        s.started = true;
      }
      ev.preventDefault();
      setDrag({ id: s.id, from: s.from, x: ev.clientX, y: ev.clientY, over: hitTest(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const s = press.current;
      press.current = null;
      if (!s?.started) return;
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
      drop(s.id, s.from, ev.type === "pointercancel" ? null : hitTest(ev.clientX, ev.clientY));
      setDrag(null);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const tap = (id: string, closeSheet = false) => {
    if (suppressClick.current) return;
    onSelect(id);
    if (closeSheet) setOpen(false);
  };

  const togglePin = (id: string) =>
    setPinned((p) => (p.includes(id) ? (p.length > 1 ? p.filter((x) => x !== id) : p) : p.length >= MAX_PINNED ? p : [...p, id]));

  const Marker = () => <div className={vertical ? "self-stretch h-[3px] rounded-full shrink-0" : "self-stretch w-[3px] rounded-full shrink-0"} style={{ background: fl.focus }} />;
  const flow = vertical ? "flex-col items-center" : "items-start";
  const dragTool = drag ? toolById(drag.id) : null;

  return (
    <div ref={ref} className={vertical ? "absolute top-4 right-4 bottom-4 flex flex-row-reverse items-start gap-[8px]" : "absolute top-4 right-4 flex flex-col items-end gap-[8px]"}>
      <Card className={`p-[8px] flex ${flow} gap-[4px] shrink-0`}>
        <div
          ref={barRef}
          className={`flex ${flow} gap-[4px] ${vertical ? "min-w-[108px]" : "min-h-[84px]"} rounded-[8px]`}
          style={drag && drag.over !== null ? { background: "rgba(0,154,206,0.06)" } : undefined}
        >
          {barIds.map((id, i) => (
            <div key={id} className={`flex ${flow} gap-[4px]`}>
              {drag?.over === i && <Marker />}
              <div data-slot className="touch-none" onPointerDown={(e) => beginPress(e, id, "bar")}>
                <ToolTile tool={toolById(id)} active={active === id} onClick={() => tap(id)} />
              </div>
            </div>
          ))}
          {drag?.over === barIds.length && <Marker />}
        </div>
        <div className={vertical ? "self-stretch h-px my-[4px]" : "self-stretch w-px mx-[4px]"} style={{ background: fl.borderSubtle }} />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex flex-col items-center gap-[4px] w-[96px] cursor-pointer group"
        >
          <span
            className="flex items-center justify-center size-[60px] rounded-[8px] group-hover:bg-[#f4f4f4]"
            style={open || (drag?.from === "bar" && drag.over === null) ? { background: "#f4f4f4" } : undefined}
          >
            <MoreHorizontal size={28} strokeWidth={1.5} />
          </span>
          <span style={{ fontFamily: fl.font, fontSize: 14, lineHeight: "20px", color: fl.textPrimary }}>
            More ({tools.length - pinned.length})
          </span>
        </button>
      </Card>

      {open && (
        <Card className={vertical ? "p-[16px] w-[400px] max-h-full overflow-auto" : "p-[16px] w-[600px] max-h-[70vh] overflow-auto"}>
          <p className="mb-[12px]" style={{ fontFamily: fl.font, fontSize: 14, color: fl.textSecondary }}>
            Tap a tool to use it. Drag it onto the {vertical ? "rail" : "bar"} to pin it there, or drag a bar tool off to remove it. Up to {MAX_PINNED} tools.
          </p>
          {CATEGORIES.filter((cat) => tools.some((t) => t.category === cat)).map((cat) => (
            <div key={cat} className="mb-[12px]">
              <p className="mb-[4px]" style={{ fontFamily: fl.font, fontSize: 16, fontWeight: 500, color: fl.textPrimary }}>{cat}</p>
              <div className={`grid ${vertical ? "grid-cols-3" : "grid-cols-5"} gap-[4px]`}>
                {tools.filter((t) => t.category === cat).map((t) => {
                  const isPinned = pinned.includes(t.id);
                  return (
                    <div
                      key={t.id}
                      className="touch-none"
                      style={{ opacity: drag?.id === t.id ? 0.35 : 1 }}
                      onPointerDown={(e) => beginPress(e, t.id, "sheet")}
                    >
                      <ToolTile
                        tool={t}
                        active={active === t.id}
                        onClick={() => tap(t.id, true)}
                        badge={
                          <span
                            role="button"
                            tabIndex={0}
                            title={isPinned ? "Unpin" : "Pin to toolbar"}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePin(t.id);
                            }}
                            className="absolute -top-[6px] -right-[6px] flex items-center justify-center size-[28px] rounded-full bg-white"
                            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.2)", color: isPinned ? fl.focus : fl.textTertiary }}
                          >
                            {isPinned ? <Pin size={14} /> : <PinOff size={14} />}
                          </span>
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Drag ghost */}
      {drag && dragTool && (
        <div
          className="fixed z-50 pointer-events-none flex flex-col items-center gap-[4px]"
          style={{ left: drag.x, top: drag.y, transform: "translate(-50%, -50%)" }}
        >
          <span
            className="flex items-center justify-center size-[64px] rounded-[8px] bg-white"
            style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.25)", outline: `2px solid ${fl.focus}` }}
          >
            <ToolIcon tool={dragTool} />
          </span>
          <span
            className="px-[8px] py-[2px] rounded-[4px] whitespace-nowrap"
            style={{ fontFamily: fl.font, fontSize: 12, background: "rgba(18,18,18,0.85)", color: "white" }}
          >
            {drag.over !== null ? (drag.from === "bar" ? "Move here" : "Pin here") : drag.from === "bar" ? "Release to remove" : "Drop on the bar"}
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Option 2 — Category tabs ── */
function CategoryTabsToolbar({ active, onSelect }: OptionProps) {
  const [cat, setCat] = useState<Category | "All">("View");
  const tools = cat === "All" ? TOOLS : TOOLS.filter((t) => t.category === cat);
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[calc(100%-32px)]">
      <Card className="p-[8px] flex flex-col gap-[8px]">
        <div className="flex gap-[4px] p-[4px] rounded-[8px] self-center" style={{ background: fl.fieldBg }} role="tablist">
          {(["All", ...CATEGORIES] as const).map((c) => {
            const count = c === "All" ? TOOLS.length : TOOLS.filter((t) => t.category === c).length;
            const sel = cat === c;
            return (
              <button
                key={c}
                role="tab"
                aria-selected={sel}
                onClick={() => setCat(c)}
                className="h-[44px] px-[16px] rounded-[6px] cursor-pointer"
                style={{
                  background: sel ? "white" : "transparent",
                  boxShadow: sel ? "0 1px 3px rgba(0,0,0,0.1)" : undefined,
                  fontFamily: fl.font,
                  fontSize: 16,
                  color: sel ? fl.textPrimary : fl.textSecondary,
                }}
              >
                {c} <span style={{ color: fl.textTertiary }}>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-[4px] overflow-x-auto max-w-[900px] pb-[2px]">
          {tools.map((t) => (
            <ToolTile key={t.id} tool={t} active={active === t.id} onClick={() => onSelect(t.id)} />
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ── Option 3 — Rail with flyouts (Illustrator-style, touch-first) ──
 * Each slot has two large targets instead of a tiny corner triangle:
 *   • the 60×60 icon runs the group's last-used tool
 *   • the full-width 44px "Group ›" label opens the flyout
 * Press-and-hold on the icon (400 ms) also opens it, with a fill that shows the hold progressing.
 * Flyout rows are 64px tall and the flyout lines up with its slot. */
function RailFlyoutToolbar({ active, onSelect }: OptionProps) {
  const [lastUsed, setLastUsed] = useState<Record<Category, string>>({
    View: "color", Analyze: "occ", Edit: "trim", Capture: "shot",
  });
  const [openCat, setOpenCat] = useState<Category | null>(null);
  const [holding, setHolding] = useState<Category | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, openCat !== null, () => setOpenCat(null));
  const pressTimer = useRef<number | null>(null);
  const opened = useRef(false);

  const clearHold = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
    setHolding(null);
  };

  const SLOT_H = 120; // 60 icon + 44 label + gaps

  return (
    <div ref={ref} className="absolute top-4 right-4 flex items-start gap-[8px] flex-row-reverse">
      <Card className="p-[8px] flex flex-col gap-[4px]">
        {CATEGORIES.map((cat, i) => {
          const t = toolById(lastUsed[cat]);
          const groupActive = !!active && toolById(active).category === cat;
          const isOpen = openCat === cat;
          return (
            <div key={cat} className="flex flex-col items-center w-[96px]" style={{ height: SLOT_H - 4 }}>
              {i > 0 && <div className="w-[60px] h-px mb-[4px]" style={{ background: fl.borderSubtle }} />}
              <button
                type="button"
                title={`${t.label} — hold to see all ${cat} tools`}
                onPointerDown={() => {
                  opened.current = false;
                  setHolding(cat);
                  pressTimer.current = window.setTimeout(() => {
                    opened.current = true;
                    setOpenCat(cat);
                    setHolding(null);
                  }, 400);
                }}
                onPointerUp={clearHold}
                onPointerLeave={clearHold}
                onPointerCancel={clearHold}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (opened.current) return; // the hold already opened the flyout
                  onSelect(t.id);
                  setOpenCat(null);
                }}
                className="relative flex items-center justify-center size-[60px] rounded-[8px] overflow-hidden cursor-pointer select-none touch-manipulation hover:bg-[#f4f4f4]"
                style={groupActive ? { background: ACTIVE_BG } : undefined}
              >
                {/* hold progress */}
                <span
                  className="absolute inset-x-0 bottom-0"
                  style={{
                    height: holding === cat ? "100%" : "0%",
                    background: "rgba(0,154,206,0.18)",
                    transition: holding === cat ? "height 400ms linear" : "none",
                  }}
                />
                <ToolIcon tool={t} />
              </button>
              <button
                type="button"
                onClick={() => setOpenCat((c) => (c === cat ? null : cat))}
                aria-expanded={isOpen}
                aria-label={`All ${cat} tools`}
                className="flex items-center justify-center gap-[2px] w-full h-[44px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                style={isOpen ? { background: fl.fieldBg } : undefined}
              >
                <span style={{ fontFamily: fl.font, fontSize: 14, color: groupActive ? fl.focus : fl.textPrimary }}>{cat}</span>
                <ChevronRight
                  size={16}
                  strokeWidth={2}
                  color={fl.textSecondary}
                  style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 150ms" }}
                />
              </button>
            </div>
          );
        })}
      </Card>

      {openCat && (
        <Card className="p-[8px] w-[300px]" style={{ marginTop: CATEGORIES.indexOf(openCat) * SLOT_H }}>
          <p className="px-[12px] py-[6px]" style={{ fontFamily: fl.font, fontSize: 14, color: fl.textSecondary }}>
            {openCat} · {TOOLS.filter((t) => t.category === openCat).length} tools
          </p>
          {TOOLS.filter((t) => t.category === openCat).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setLastUsed((l) => ({ ...l, [openCat]: t.id }));
                onSelect(t.id);
                setOpenCat(null);
              }}
              className="flex items-center gap-[12px] w-full h-[64px] px-[12px] rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer touch-manipulation"
              style={active === t.id ? { background: ACTIVE_BG } : undefined}
            >
              <ToolIcon tool={t} size={40} />
              <span className="flex-1 text-left" style={{ fontFamily: fl.font, fontSize: 18, color: fl.textPrimary }}>{t.label}</span>
              {t.id === lastUsed[openCat] && (
                <span style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary }}>On rail</span>
              )}
            </button>
          ))}
        </Card>
      )}
    </div>
  );
}

/* ── Option 4 — Mode dock ── */
function ModeDockToolbar({ active, onSelect }: OptionProps) {
  const [mode, setMode] = useState<Category>("View");
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-[8px]">
      <Card className="p-[8px] flex gap-[4px]">
        {TOOLS.filter((t) => t.category === mode).map((t) => (
          <ToolTile key={t.id} tool={t} active={active === t.id} onClick={() => onSelect(t.id)} />
        ))}
      </Card>
      <div className="flex gap-[4px] p-[6px] rounded-full" style={{ background: "rgba(18,18,18,0.88)" }}>
        {CATEGORIES.map((c) => {
          const sel = mode === c;
          const hasActive = !!active && toolById(active).category === c;
          return (
            <button
              key={c}
              onClick={() => setMode(c)}
              className="relative h-[48px] px-[24px] rounded-full cursor-pointer"
              style={{ background: sel ? "white" : "transparent", fontFamily: fl.font, fontSize: 16, color: sel ? fl.textPrimary : "white" }}
            >
              {c}
              {hasActive && !sel && (
                <span className="absolute top-[8px] right-[12px] size-[6px] rounded-full" style={{ background: ACTIVE_BG }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Option 5 — Favorites + tool search ── */
function FavoritesSearchToolbar({ active, onSelect }: OptionProps) {
  const favorites = ["color", "review", "occ", "margin", "trim"];
  const [recent, setRecent] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const select = (id: string) => {
    onSelect(id);
    if (!favorites.includes(id)) setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 2));
    setOpen(false);
    setQ("");
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, []);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return TOOLS.filter((t) => !s || t.label.toLowerCase().includes(s) || t.category.toLowerCase().includes(s));
  }, [q]);

  return (
    <>
      <div className="absolute top-4 right-4">
        <Card className="p-[8px] flex items-center gap-[8px]">
          {[...favorites, ...recent].map((id, i) => (
            <div key={id} className="flex items-center gap-[8px]">
              {i === favorites.length && <div className="w-px h-[40px]" style={{ background: fl.borderSubtle }} />}
              <ToolTile tool={toolById(id)} active={active === id} onClick={() => select(id)} showLabel={false} />
            </div>
          ))}
          <div className="w-px h-[40px]" style={{ background: fl.borderSubtle }} />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-[8px] h-[60px] px-[16px] rounded-[8px] cursor-pointer hover:bg-[#f4f4f4]"
            style={{ background: fl.fieldBg }}
          >
            <Search size={22} strokeWidth={1.75} />
            <span style={{ fontFamily: fl.font, fontSize: 16, color: fl.textSecondary }}>All tools</span>
            <kbd className="ml-[4px] px-[6px] rounded-[4px] bg-white" style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary }}>⌘K</kbd>
          </button>
        </Card>
      </div>

      {open && (
        <div className="absolute inset-0 flex items-start justify-center pt-[80px] z-20" style={{ background: "rgba(0,0,0,0.25)" }} onPointerDown={() => setOpen(false)}>
          <Card className="w-[560px] max-h-[70%] flex flex-col overflow-hidden">
            <div onPointerDown={(e) => e.stopPropagation()} className="flex flex-col min-h-0">
              <div className="flex items-center gap-[12px] px-[16px] h-[60px] border-b" style={{ borderColor: fl.borderSubtle }}>
                <Search size={22} strokeWidth={1.75} color={fl.textSecondary} />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && results[0]) select(results[0].id);
                  }}
                  placeholder="Search tools — e.g. margin, measure, edit"
                  className="flex-1 outline-none"
                  style={{ fontFamily: fl.font, fontSize: 18, color: fl.textPrimary }}
                />
                <button onClick={() => setOpen(false)} className="cursor-pointer" aria-label="Close">
                  <X size={22} />
                </button>
              </div>
              <div className="overflow-auto p-[8px]">
                {results.length === 0 && (
                  <p className="p-[16px]" style={{ fontFamily: fl.font, fontSize: 16, color: fl.textTertiary }}>No tools match “{q}”.</p>
                )}
                {results.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => select(t.id)}
                    className="flex items-center gap-[12px] w-full h-[56px] px-[8px] rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer"
                    style={active === t.id ? { background: ACTIVE_BG } : undefined}
                  >
                    <ToolIcon tool={t} size={40} />
                    <span className="flex-1 text-left" style={{ fontFamily: fl.font, fontSize: 16, color: fl.textPrimary }}>{t.label}</span>
                    <span style={{ fontFamily: fl.font, fontSize: 14, color: fl.textTertiary }}>{t.category}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

/* ── Option 6 — Expanding edge strip (vertical) ──
 * Icon-only strip on the right edge. The chevron expands it downward into a
 * labeled list of every tool (labels sit left of the icons, like camera apps). */
function EdgeStripToolbar({ active, onSelect }: OptionProps) {
  const [expanded, setExpanded] = useState(false);
  const base = ["color", "review", "occ", "margin", "trim"];
  const shown = expanded ? TOOLS.map((t) => t.id) : active && !base.includes(active) ? [...base.slice(0, -1), active] : base;
  return (
    <div className="absolute top-4 right-4 bottom-4 flex flex-col items-end pointer-events-none">
      <Card className="pointer-events-auto p-[6px] flex flex-col items-end max-h-full overflow-y-auto">
        {shown.map((id, i) => {
          const t = toolById(id);
          const sel = active === id;
          const newGroup = expanded && (i === 0 || TOOLS[i - 1].category !== t.category);
          return (
            <div key={id} className="flex flex-col items-end w-full">
              {newGroup && (
                <p className="self-start px-[12px] pt-[8px] pb-[2px]" style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary, textTransform: "uppercase" }}>
                  {t.category}
                </p>
              )}
              <button
                type="button"
                onClick={() => onSelect(id)}
                title={t.label}
                className="flex items-center justify-end gap-[12px] h-[56px] w-full pl-[12px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                style={sel ? { background: ACTIVE_BG } : undefined}
              >
                {expanded && (
                  <span className="whitespace-nowrap" style={{ fontFamily: fl.font, fontSize: 16, color: sel ? fl.focus : fl.textPrimary }}>{t.label}</span>
                )}
                <span className="flex items-center justify-center size-[56px] shrink-0">
                  <ToolIcon tool={t} size={44} />
                </span>
              </button>
            </div>
          );
        })}
        <div className="h-px w-full my-[4px]" style={{ background: fl.borderSubtle }} />
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="flex items-center justify-end gap-[12px] h-[56px] w-full pl-[12px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
        >
          {expanded && <span style={{ fontFamily: fl.font, fontSize: 16, color: fl.textPrimary }}>Close</span>}
          <span className="flex flex-col items-center justify-center size-[56px] shrink-0">
            {expanded ? <ChevronUp size={24} /> : <><ChevronDown size={24} /><span style={{ fontFamily: fl.font, fontSize: 11, color: fl.textSecondary }}>+{TOOLS.length - base.length}</span></>}
          </span>
        </button>
      </Card>
    </div>
  );
}

/* ── Option 7 — Rail + expandable panel (vertical, right edge) ──
 * The rail holds 5 quick tools you tap to use right away. "Expand" opens a
 * panel to the left of the rail with every tool, grouped by category, as large
 * tiles. "Collapse" folds it back. An active tool outside the quick set
 * borrows the last rail slot so the selection stays visible. */
function RailPanelToolbar({ active, onSelect }: OptionProps) {
  const [expanded, setExpanded] = useState(false);
  const quick = ["color", "review", "occ", "margin", "trim"];
  const railIds = active && !quick.includes(active) ? [...quick.slice(0, -1), active] : quick;
  return (
    <div className="absolute top-4 right-4 bottom-4 flex flex-row-reverse items-start gap-[8px] pointer-events-none">
      <Card className="pointer-events-auto p-[6px] flex flex-col gap-[4px] w-[96px]">
        {railIds.map((id) => {
          const t = toolById(id);
          const sel = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              title={t.label}
              aria-pressed={sel}
              className="flex flex-col items-center justify-center gap-[2px] h-[84px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
              style={sel ? { background: ACTIVE_BG } : undefined}
            >
              <ToolIcon tool={t} size={44} />
              <span className="max-w-full truncate px-[2px]" style={{ fontFamily: fl.font, fontSize: 13, color: sel ? fl.focus : fl.textPrimary }}>{t.label}</span>
            </button>
          );
        })}
        <div className="h-px mx-[8px] my-[2px]" style={{ background: fl.borderSubtle }} />
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="flex flex-col items-center justify-center gap-[2px] h-[76px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
          style={expanded ? { background: fl.fieldBg } : undefined}
        >
          <ChevronRight size={24} style={{ transform: expanded ? "none" : "rotate(180deg)", transition: "transform 150ms" }} />
          <span style={{ fontFamily: fl.font, fontSize: 13, color: fl.textPrimary }}>{expanded ? "Collapse" : `Expand +${TOOLS.length - quick.length}`}</span>
        </button>
      </Card>

      {expanded && (
        <Card className="pointer-events-auto w-[280px] max-h-full p-[12px] flex flex-col gap-[12px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <p style={{ fontFamily: fl.font, fontSize: 18, fontWeight: 500, color: fl.textPrimary }}>All tools</p>
            <button onClick={() => setExpanded(false)} className="flex items-center justify-center size-[44px] rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer" aria-label="Collapse panel">
              <X size={20} />
            </button>
          </div>
          {CATEGORIES.map((c) => (
            <div key={c} className="flex flex-col gap-[6px]">
              <p style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary, textTransform: "uppercase" }}>{c}</p>
              <div className="grid grid-cols-2 gap-[8px]">
                {TOOLS.filter((t) => t.category === c).map((t) => {
                  const sel = active === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelect(t.id)}
                      className="flex flex-col items-center justify-center gap-[6px] h-[96px] rounded-[8px] border cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                      style={{ borderColor: sel ? fl.focus : fl.borderSubtle, background: sel ? ACTIVE_BG : undefined }}
                    >
                      <ToolIcon tool={t} size={40} />
                      <span className="px-[4px] text-center" style={{ fontFamily: fl.font, fontSize: 14, lineHeight: "18px", color: fl.textPrimary }}>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

/* ── Option 8 — Vertical accordion (vertical) ──
 * Right-side column of category sections. One section is open at a time and
 * shows its tools as labeled rows; closed sections show a single header row. */
function AccordionToolbar({ active, onSelect }: OptionProps) {
  const [openCat, setOpenCat] = useState<Category>("View");
  return (
    <div className="absolute top-4 right-4 bottom-4 flex flex-col items-end pointer-events-none">
      <Card className="pointer-events-auto w-[240px] p-[6px] flex flex-col max-h-full overflow-y-auto">
        {CATEGORIES.map((c, i) => {
          const sel = openCat === c;
          const tools = TOOLS.filter((t) => t.category === c);
          const activeHere = tools.find((t) => t.id === active);
          return (
            <div key={c} className="flex flex-col">
              {i > 0 && <div className="h-px mx-[8px] my-[2px]" style={{ background: fl.borderSubtle }} />}
              <button
                type="button"
                onClick={() => setOpenCat(c)}
                aria-expanded={sel}
                className="flex items-center gap-[8px] h-[52px] px-[12px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
              >
                <span className="flex-1 text-left" style={{ fontFamily: fl.font, fontSize: 16, fontWeight: 500, color: fl.textPrimary }}>{c}</span>
                {!sel && activeHere && (
                  <span className="truncate max-w-[100px]" style={{ fontFamily: fl.font, fontSize: 13, color: fl.focus }}>{activeHere.label}</span>
                )}
                <span style={{ fontFamily: fl.font, fontSize: 13, color: fl.textTertiary }}>{tools.length}</span>
                <ChevronDown size={18} style={{ transform: sel ? "rotate(180deg)" : "none", transition: "transform 150ms" }} />
              </button>
              {sel &&
                tools.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelect(t.id)}
                    className="flex items-center gap-[12px] h-[56px] px-[12px] rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                    style={active === t.id ? { background: ACTIVE_BG } : undefined}
                  >
                    <ToolIcon tool={t} size={36} />
                    <span style={{ fontFamily: fl.font, fontSize: 16, color: fl.textPrimary }}>{t.label}</span>
                  </button>
                ))}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

/* ── Option 9 — Vertical Priority + More (right edge, fills to the end) ──
 * The rail runs the full canvas height and shows as many tools as fit
 * (measured live with ResizeObserver). The last slot is "More +N", which
 * opens a panel to the LEFT of the rail with the tools that did not fit.
 * An active overflow tool borrows the last tool slot so it stays visible. */
const V_SLOT = 80; // px per rail slot (44 icon + label + padding)
const V_GAP = 4;

function VerticalPriorityToolbar({ active, onSelect, tools = TOOLS }: OptionProps & { tools?: Tool[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(6);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useOutside(wrapRef, open, () => setOpen(false));

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const h = entry.contentRect.height - 12; // card padding
      // slots for tools + 1 slot for More
      const n = Math.floor((h + V_GAP) / (V_SLOT + V_GAP)) - 1;
      setCapacity(Math.max(1, Math.min(n, tools.length)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tools.length]);

  const allFit = capacity >= tools.length;
  const base = tools.slice(0, allFit ? tools.length : capacity).map((t) => t.id);
  const railIds = active && !base.includes(active) ? [...base.slice(0, -1), active] : base;
  const overflow = tools.filter((t) => !railIds.includes(t.id));

  return (
    <div ref={wrapRef} className="absolute top-4 right-4 bottom-4 flex flex-row-reverse items-stretch gap-[8px] pointer-events-none">
      <div ref={railRef} className="pointer-events-auto h-full">
        <Card className="p-[6px] h-full flex flex-col gap-[4px] w-[96px]">
          {railIds.map((id) => {
            const t = toolById(id);
            const sel = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                title={t.label}
                aria-pressed={sel}
                className="flex flex-col items-center justify-center gap-[2px] shrink-0 rounded-[8px] cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                style={{ height: V_SLOT, background: sel ? ACTIVE_BG : undefined }}
              >
                <ToolIcon tool={t} size={44} />
                <span className="max-w-full truncate px-[2px]" style={{ fontFamily: fl.font, fontSize: 13, color: sel ? fl.focus : fl.textPrimary }}>{t.label}</span>
              </button>
            );
          })}
          {overflow.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="mt-auto flex flex-col items-center justify-center gap-[2px] shrink-0 rounded-[8px] border-t cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
              style={{ height: V_SLOT, borderColor: fl.borderSubtle, background: open ? fl.fieldBg : undefined }}
            >
              <MoreHorizontal size={26} strokeWidth={1.5} />
              <span style={{ fontFamily: fl.font, fontSize: 13, color: fl.textPrimary }}>More +{overflow.length}</span>
            </button>
          )}
        </Card>
      </div>

      {open && overflow.length > 0 && (
        <Card className="pointer-events-auto self-end w-[280px] max-h-full p-[12px] flex flex-col gap-[12px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <p style={{ fontFamily: fl.font, fontSize: 18, fontWeight: 500, color: fl.textPrimary }}>More tools</p>
            <button onClick={() => setOpen(false)} className="flex items-center justify-center size-[44px] rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer" aria-label="Close">
              <X size={20} />
            </button>
          </div>
          {CATEGORIES.filter((c) => overflow.some((t) => t.category === c)).map((c) => (
            <div key={c} className="flex flex-col gap-[6px]">
              <p style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary, textTransform: "uppercase" }}>{c}</p>
              <div className="grid grid-cols-2 gap-[8px]">
                {overflow.filter((t) => t.category === c).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelect(t.id);
                      setOpen(false);
                    }}
                    className="flex flex-col items-center justify-center gap-[6px] h-[96px] rounded-[8px] border cursor-pointer touch-manipulation hover:bg-[#f4f4f4]"
                    style={{ borderColor: fl.borderSubtle }}
                  >
                    <ToolIcon tool={t} size={40} />
                    <span className="px-[4px] text-center" style={{ fontFamily: fl.font, fontSize: 14, lineHeight: "18px", color: fl.textPrimary }}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
 * SPREAD — tools placed around the page instead of in one toolbar
 * ════════════════════════════════════════════════════════════════════════ */

const byCat = (c: Category) => TOOLS.filter((t) => t.category === c);

/** A small cluster of tools with its own overflow. Used by the spread options. */
function ZoneCluster({
  title,
  tools,
  max,
  dir,
  popSide,
  active,
  onSelect,
  labels = false,
  hideTitle = false,
  lead,
}: OptionProps & {
  /** Content placed at the start of the same toolbar, followed by a divider */
  lead?: React.ReactNode;
  /** Hide the small category label (the title stays as the +N tooltip) */
  hideTitle?: boolean;
  title: string;
  tools: Tool[];
  max: number;
  dir: "row" | "col";
  popSide: "top" | "bottom" | "left" | "right";
  labels?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, open, () => setOpen(false));
  const base = tools.slice(0, max);
  const shown = active && tools.some((t) => t.id === active) && !base.some((t) => t.id === active) ? [...base.slice(0, -1), toolById(active)] : base;
  const rest = tools.filter((t) => !shown.includes(t));
  const pop: React.CSSProperties =
    popSide === "top" ? { bottom: "calc(100% + 8px)", left: 0 }
    : popSide === "bottom" ? { top: "calc(100% + 8px)", right: 0 }
    : popSide === "left" ? { right: "calc(100% + 8px)", bottom: 0 }
    : { left: "calc(100% + 8px)", top: 0 };
  return (
    <div ref={ref} className="relative pointer-events-auto">
      <Card className={`p-[4px] flex ${dir === "row" ? "flex-row items-end" : "flex-col items-center"} gap-[4px]`}>
        {lead}
        {lead && <span className={dir === "row" ? "self-stretch w-px my-[8px] mx-[4px]" : "self-stretch h-px mx-[8px] my-[4px]"} style={{ background: fl.borderSubtle }} />}
        {!hideTitle && <span
          className="self-center px-[6px]"
          style={{ fontFamily: fl.font, fontSize: 11, color: fl.textTertiary, textTransform: "uppercase", writingMode: dir === "col" ? "vertical-rl" : undefined, transform: dir === "col" ? "rotate(180deg)" : undefined }}
        >
          {title}
        </span>}
        {shown.map((t) => (
          <ToolTile key={t.id} tool={t} active={active === t.id} onClick={() => onSelect(t.id)} showLabel={labels} width={labels ? 108 : 88} />
        ))}
        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            title={`${rest.length} more ${title} tools`}
            className="flex flex-col items-center justify-center size-[60px] rounded-[8px] cursor-pointer hover:bg-[#f4f4f4]"
            style={{ background: open ? fl.fieldBg : undefined }}
          >
            <MoreHorizontal size={22} strokeWidth={1.5} />
            <span style={{ fontFamily: fl.font, fontSize: 12, color: fl.textSecondary }}>+{rest.length}</span>
          </button>
        )}
      </Card>
      {open && (
        <Card className="absolute z-10 p-[8px] grid grid-cols-2 gap-[4px] w-[200px]" style={pop}>
          {rest.map((t) => (
            <ToolTile key={t.id} tool={t} active={active === t.id} onClick={() => { onSelect(t.id); setOpen(false); }} width={88} />
          ))}
        </Card>
      )}
    </div>
  );
}

/* ── Option 10 — Zones by job ──
 * Each category gets its own home on the page, like Illustrator's
 * tools / control bar / panels split: View top-left, Capture top-right,
 * Analyze down the right edge, Edit along the bottom. Each zone has its own +N. */
function ZonesToolbar(p: OptionProps) {
  return (
    <div className="absolute inset-4 pointer-events-none">
      <div className="absolute top-0 left-0"><ZoneCluster {...p} title="View" tools={byCat("View")} max={4} dir="row" popSide="bottom" /></div>
      <div className="absolute top-0 right-0"><ZoneCluster {...p} title="Capture" tools={byCat("Capture")} max={2} dir="row" popSide="bottom" /></div>
      <div className="absolute right-0 top-1/2 -translate-y-1/2"><ZoneCluster {...p} title="Analyze" tools={byCat("Analyze")} max={4} dir="col" popSide="left" /></div>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2"><ZoneCluster {...p} title="Edit" tools={byCat("Edit")} max={4} dir="row" popSide="top" labels /></div>
    </div>
  );
}

/* ── Option 11 — Thumb zones (two-hand tablet) ──
 * Tools sit in the two bottom corners, where thumbs rest while holding a tablet.
 * Left hand: View + Capture. Right hand: Analyze + Edit (the heavier tools). */
function ThumbZonesToolbar(p: OptionProps) {
  return (
    <div className="absolute inset-4 pointer-events-none">
      <div className="absolute bottom-[56px] left-0 flex flex-col items-start gap-[8px]">
        <ZoneCluster {...p} title="Capture" tools={byCat("Capture")} max={2} dir="row" popSide="right" />
        <ZoneCluster {...p} title="View" tools={byCat("View")} max={3} dir="row" popSide="right" />
      </div>
      <div className="absolute bottom-0 right-0 flex flex-col items-end gap-[8px]">
        <ZoneCluster {...p} title="Analyze" tools={byCat("Analyze")} max={4} dir="row" popSide="left" />
        <ZoneCluster {...p} title="Edit" tools={byCat("Edit")} max={4} dir="row" popSide="left" />
      </div>
    </div>
  );
}

/* Long-press / right-click anywhere on the canvas → callback with local point.
 * A drag (orbiting the model) cancels it, so the 3D controls keep working. */
function useCanvasPress(hostRef: React.RefObject<HTMLDivElement>, onPress: (x: number, y: number) => void, holdMs = 450) {
  useEffect(() => {
    const host = hostRef.current?.parentElement;
    if (!host) return;
    let timer = 0, sx = 0, sy = 0;
    const local = (e: MouseEvent) => {
      const r = host.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).tagName !== "CANVAS" || e.button !== 0) return;
      sx = e.clientX; sy = e.clientY;
      const [x, y] = local(e);
      timer = window.setTimeout(() => onPress(x, y), holdMs);
    };
    const move = (e: PointerEvent) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { clearTimeout(timer); timer = 0; } };
    const up = () => { clearTimeout(timer); timer = 0; };
    const ctx = (e: MouseEvent) => {
      if ((e.target as HTMLElement).tagName !== "CANVAS") return;
      e.preventDefault();
      const [x, y] = local(e);
      onPress(x, y);
    };
    host.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    host.addEventListener("contextmenu", ctx);
    return () => {
      clearTimeout(timer);
      host.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      host.removeEventListener("contextmenu", ctx);
    };
  }, [hostRef, onPress, holdMs]);
}

/* ── Option 12 — Radial at touch ──
 * No permanent toolbar. Long-press (or right-click) on the canvas opens a pie
 * at the finger: 4 categories, then that category's tools in a ring.
 * Only the active tool stays on screen, as a chip at the bottom. */
function RadialToolbar({ active, onSelect }: OptionProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [cat, setCat] = useState<Category | null>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  useOutside(ringRef, !!at, () => { setAt(null); setCat(null); });
  useCanvasPress(hostRef, useMemo(() => (x: number, y: number) => { setAt({ x, y }); setCat(null); }, []));

  const items: { key: string; label: string; Glyph: Tool["Glyph"]; onClick: () => void; sel?: boolean }[] = cat
    ? byCat(cat).map((t) => ({ key: t.id, label: t.label, Glyph: t.Glyph, sel: active === t.id, onClick: () => { onSelect(t.id); setAt(null); setCat(null); } }))
    : CATEGORIES.map((c) => ({ key: c, label: c, Glyph: byCat(c)[0].Glyph, onClick: () => setCat(c) }));
  const R = cat ? 120 : 96;

  return (
    <div ref={hostRef} className="absolute inset-0 pointer-events-none">
      {!at && (
        <div className="absolute left-1/2 -translate-x-1/2 top-4 px-[14px] py-[8px] rounded-full bg-white/90" style={{ fontFamily: fl.font, fontSize: 14, color: fl.textSecondary, boxShadow: CARD_SHADOW }}>
          Press and hold on the canvas (or right-click) to open tools
        </div>
      )}
      {at && (
        <div ref={ringRef} className="absolute pointer-events-auto" style={{ left: at.x, top: at.y }}>
          <button
            type="button"
            onClick={() => (cat ? setCat(null) : setAt(null))}
            className="absolute -translate-x-1/2 -translate-y-1/2 size-[64px] rounded-full bg-white flex items-center justify-center cursor-pointer"
            style={{ boxShadow: CARD_SHADOW, fontFamily: fl.font, fontSize: 13, color: fl.textSecondary }}
          >
            {cat ? "Back" : <X size={22} />}
          </button>
          {items.map((it, i) => {
            const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
            const G = it.Glyph;
            return (
              <button
                key={it.key}
                type="button"
                onClick={it.onClick}
                title={it.label}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center gap-[2px] size-[76px] rounded-full bg-white cursor-pointer hover:bg-[#f4f4f4]"
                style={{ left: Math.cos(a) * R, top: Math.sin(a) * R, boxShadow: CARD_SHADOW, background: it.sel ? ACTIVE_BG : undefined }}
              >
                <G size={24} strokeWidth={1.5} color={fl.textPrimary} />
                <span className="max-w-[70px] truncate" style={{ fontFamily: fl.font, fontSize: 11, color: fl.textPrimary }}>{it.label}</span>
              </button>
            );
          })}
        </div>
      )}
      {active && (
        <div className="absolute right-4 bottom-4 pointer-events-auto">
          <Card className="flex items-center gap-[8px] pl-[8px] pr-[4px] h-[52px]">
            <ToolIcon tool={toolById(active)} size={36} />
            <span style={{ fontFamily: fl.font, fontSize: 15, color: fl.textPrimary }}>{toolById(active).label}</span>
            <button onClick={() => onSelect(active)} className="size-[44px] flex items-center justify-center rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer" aria-label="Turn off"><X size={18} /></button>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ── Option 13 — Context bar on the model ──
 * View tools stay as a small pill top-left (always needed). Tapping/holding the
 * model opens a floating bar right where you touched, with the work tools
 * (Analyze + Edit) — the tools follow your attention instead of the screen edge. */
function ContextBarToolbar({ active, onSelect }: OptionProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [tab, setTab] = useState<Category>("Analyze");
  useOutside(barRef, !!at, () => setAt(null));
  useCanvasPress(hostRef, useMemo(() => (x: number, y: number) => setAt({ x, y }), []), 350);
  const work = byCat(tab);

  return (
    <div ref={hostRef} className="absolute inset-4 pointer-events-none">
      <div className="absolute top-0 left-0">
        <ZoneCluster active={active} onSelect={onSelect} title="View" tools={byCat("View")} max={5} dir="row" popSide="bottom" />
      </div>
      <div className="absolute top-0 right-0">
        <ZoneCluster active={active} onSelect={onSelect} title="Capture" tools={byCat("Capture")} max={4} dir="row" popSide="bottom" />
      </div>
      {!at && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0 px-[14px] py-[8px] rounded-full bg-white/90" style={{ fontFamily: fl.font, fontSize: 14, color: fl.textSecondary, boxShadow: CARD_SHADOW }}>
          Press and hold on the model for Analyze / Edit tools
        </div>
      )}
      {at && (
        <div ref={barRef} className="absolute pointer-events-auto" style={{ left: at.x - 16, top: at.y - 16, transform: "translate(-50%, calc(-100% - 12px))" }}>
          <Card className="p-[6px] flex flex-col gap-[6px]">
            <div className="flex gap-[4px]">
              {(["Analyze", "Edit"] as Category[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setTab(c)}
                  className="h-[36px] px-[14px] rounded-full cursor-pointer"
                  style={{ fontFamily: fl.font, fontSize: 14, background: tab === c ? fl.textPrimary : fl.fieldBg, color: tab === c ? "#fff" : fl.textPrimary }}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex gap-[2px]">
              {work.map((t) => (
                <ToolTile key={t.id} tool={t} active={active === t.id} onClick={() => { onSelect(t.id); setAt(null); }} width={84} />
              ))}
            </div>
          </Card>
          <div className="mx-auto size-[14px] rotate-45 bg-white -mt-[8px]" style={{ boxShadow: "4px 4px 8px rgba(0,0,0,0.08)" }} />
        </div>
      )}
    </div>
  );
}

/* ── Option 14 — View + jaws left, model tools right ──
 * Two toolbars with clear jobs. Left: how you look at the scan — View tools,
 * and the jaw selector right under them. Right: tools that act on the model
 * (Analyze + Edit, Capture in its overflow), with labels and its own +N. */
const JAW_SHORT = ["Upper", "Lower", "Bite"];

/** Upper / Lower / Bite buttons, sized like ToolTile so they sit in the same toolbar */
function JawButtons({ jaw = 2, onJaw }: { jaw?: number; onJaw?: (v: number) => void }) {
  return (
    <>
      {JAW_VIEWS.map(({ label, Icon }, i) => (
        <button
          key={label}
          type="button"
          onClick={() => onJaw?.(i)}
          title={label}
          aria-pressed={jaw === i}
          className="group flex flex-col items-center gap-[4px] shrink-0 w-[72px] cursor-pointer"
        >
          <span className="flex items-center justify-center size-[60px] rounded-[8px] group-hover:bg-[#f4f4f4]" style={jaw === i ? { background: ACTIVE_BG } : undefined}>
            <Icon />
          </span>
          <span style={{ fontFamily: fl.font, fontSize: 14, lineHeight: "20px", color: jaw === i ? fl.focus : fl.textPrimary }}>{JAW_SHORT[i]}</span>
        </button>
      ))}
    </>
  );
}

// Right rail: tools that work on the model; the other View tools end up in its More panel
const MODEL_RAIL_TOOLS = [...byCat("Analyze"), ...byCat("Edit"), ...byCat("Capture"), ...byCat("View")].filter(
  (t) => !SCAN_VIEW_TOOLS.some((v) => v.id === t.id),
);

function SplitViewModelToolbar(p: OptionProps) {
  return (
    <>
      <div className="absolute top-4 left-4 pointer-events-none">
        {/* View modes have their own selection, so they never deactivate the rail's tool */}
        <ZoneCluster
          active={p.viewActive ?? null}
          onSelect={p.onViewSelect ?? (() => {})}
          title="View"
          tools={SCAN_VIEW_TOOLS}
          max={SCAN_VIEW_TOOLS.length}
          dir="row"
          popSide="bottom"
          labels
          hideTitle
          lead={<JawButtons jaw={p.jaw} onJaw={p.onJaw} />}
        />
      </div>
      {/* Option 1's Priority + More, vertical: pin, drag to reorder, drag off to unpin; More opens on the left */}
      <PriorityMoreToolbar
        active={p.active}
        onSelect={p.onSelect}
        vertical
        tools={MODEL_RAIL_TOOLS}
        initialPinned={["trim", "prepedit", "erase", "margin", "prepqc"]}
        maxPinned={6}
      />
    </>
  );
}

/* ── Option catalogue ── */

interface OptionMeta {
  key: string;
  orientation: "Horizontal" | "Vertical" | "Spread";
  name: string;
  summary: string;
  scales: string;
  tradeoff: string;
  refs: { label: string; url: string }[];
  Component: React.ComponentType<OptionProps>;
}

const mobbin = (id: string) => `https://mobbin.com/screens/${id}`;

const OPTIONS: OptionMeta[] = [
  {
    key: "priority",
    orientation: "Horizontal",
    name: "1 · Priority + More",
    summary: "The 6 most-used tools stay on the bar with labels. Everything else sits in a “More” sheet grouped by category. Drag tools to reorder the bar, drag from More onto the bar to pin, or drag a bar tool off to remove it.",
    scales: "New tools go into the More sheet; the bar never grows past 7 slots. An active unpinned tool borrows the last slot so the selection is always visible.",
    tradeoff: "Rare tools are 2 taps away. Clinics with different habits need to pin their own set.",
    refs: [
      { label: "Substack — More menu", url: mobbin("66aeee5c-0d86-4ab1-899c-e7b0bdc37eb4") },
      { label: "CapCut — Edit more (iOS)", url: mobbin("28496427-8329-4224-80bf-39d234aed516") },
    ],
    Component: PriorityMoreToolbar,
  },
  {
    key: "tabs",
    orientation: "Horizontal",
    name: "2 · Category tabs",
    summary: "A bottom dock with category tabs (All, View, Analyze, Edit, Capture) above a labeled, swipeable tool row. Close to a touch photo editor.",
    scales: "Each category holds as many tools as needed; the row scrolls sideways. A new category is one more tab.",
    tradeoff: "Switching tasks means switching tabs. The dock covers the bottom of the model.",
    refs: [
      { label: "VSCO — All tools / Essential / Light (iOS)", url: mobbin("27dfa566-de84-4cbc-8ddb-0b7246fd85d0") },
      { label: "Google Photos — Auto / Actions / Filters (iOS)", url: mobbin("a0afe998-b52c-4db2-91a2-10ece845da10") },
    ],
    Component: CategoryTabsToolbar,
  },
  {
    key: "rail",
    orientation: "Vertical",
    name: "3 · Rail with flyouts",
    summary: "Illustrator-style, made for touch: one slot per tool group. Tap the icon to use the group\u2019s last tool. Tap the “Group ›” label, or press and hold the icon, to open the whole group in 64px rows.",
    scales: "Width stays fixed at 4 slots no matter how many tools exist. Groups grow inside their flyout.",
    tradeoff: "Only one tool per group is visible at a time. The label row makes the flyout discoverable, but the rail is taller (4 × 120px).",
    refs: [
      { label: "Canva — labeled side rail", url: mobbin("22d7de15-ae76-4a00-93a5-f96c0ab81cfc") },
      { label: "Magnific — rail + panel", url: mobbin("36cc44fd-c1e4-44c8-ab4c-4eba31654aac") },
    ],
    Component: RailFlyoutToolbar,
  },
  {
    key: "modes",
    orientation: "Horizontal",
    name: "4 · Mode dock",
    summary: "A dark pill switches work modes (View, Analyze, Edit, Capture). Only the current mode’s tools show, with labels. A dot marks the mode that holds the active tool.",
    scales: "Each mode shows 4–7 tools. Tools are added to the mode they belong to, so no bar becomes crowded.",
    tradeoff: "Tools from two modes cannot sit side by side. The mode names must match how clinicians think.",
    refs: [
      { label: "Apple Photos — Adjust / Filters / Crop (iOS)", url: mobbin("0dc105f4-8259-4396-bb88-979b3c4d9a66") },
      { label: "Telegram — Draw / Sticker / Text (iOS)", url: mobbin("766163c7-1ae0-4177-97e6-55ca250aa979") },
    ],
    Component: ModeDockToolbar,
  },
  {
    key: "search",
    orientation: "Horizontal",
    name: "5 · Favorites + search",
    summary: "A compact icon-only bar of favorites, plus the 2 most recent other tools. “All tools” (or ⌘K) opens a searchable list of every tool with its category.",
    scales: "Search works for 20 or 200 tools. The bar adapts to each user through recents.",
    tradeoff: "Icons have no labels on the bar; typing is slow on a touch screen with gloves.",
    refs: [
      { label: "Canva — contextual floating bar", url: mobbin("22d7de15-ae76-4a00-93a5-f96c0ab81cfc") },
      { label: "Microsoft Loop — command menu", url: mobbin("b22adc6b-c0d8-479e-84ff-41e61604411f") },
    ],
    Component: FavoritesSearchToolbar,
  },
  {
    key: "strip",
    orientation: "Vertical",
    name: "6 · Edge strip",
    summary: "An icon-only strip on the right edge with 5 core tools. The chevron (+17) expands it down into a labeled list of every tool, grouped by category. Labels sit left of the icons, like camera apps.",
    scales: "Collapsed width never changes. Expanded, the list scrolls inside the canvas height, so any number of tools fits.",
    tradeoff: "Collapsed icons have no labels. Expanded, the list covers part of the model on the right.",
    refs: [
      { label: "YouTube — Shorts tool strip (iOS)", url: mobbin("e9abe952-de18-4794-890f-3f1d401e0f55") },
      { label: "CapCut — camera tool strip (iOS)", url: mobbin("0a1f625f-3c89-46b4-8b1d-9ac2f6a1b7ee") },
    ],
    Component: EdgeStripToolbar,
  },
  {
    key: "railpanel",
    orientation: "Vertical",
    name: "7 · Rail + panel",
    summary: "A labeled rail on the right edge with 5 quick tools you tap to use. “Expand” opens a panel next to it with every tool, grouped by category, as large tiles; “Collapse” folds it back.",
    scales: "The rail holds categories, not tools, so it stays short. Each panel can hold many tools and could add search.",
    tradeoff: "The open panel takes canvas width. It works best when the left side is free of other panels.",
    refs: [
      { label: "Adobe Express — rail + panel", url: mobbin("e537b576-5aea-4cc4-8141-02f7999a2b92") },
      { label: "Midjourney — rail + tool panel", url: mobbin("9d9a1285-70bd-43a2-a073-1caa0ff4e205") },
    ],
    Component: RailPanelToolbar,
  },
  {
    key: "accordion",
    orientation: "Vertical",
    name: "8 · Accordion",
    summary: "A right-side column of category sections. One section opens at a time with labeled 56px rows. Closed sections show their tool count and the active tool’s name.",
    scales: "New tools add rows inside their section; the column scrolls if a section grows past the canvas height.",
    tradeoff: "A fixed 240px column. Moving between categories needs one tap to open the other section.",
    refs: [
      { label: "GoDaddy — labeled vertical tool list", url: mobbin("f7b18541-0abc-4d5f-8e5d-eb629221233e") },
      { label: "Leonardo AI — sectioned side panel", url: mobbin("1552b510-fe35-446d-b756-c29f5b25a6b6") },
    ],
    Component: AccordionToolbar,
  },
  {
    key: "vpriority",
    orientation: "Vertical",
    name: "9 · Vertical Priority + More",
    summary: "A full-height rail on the right edge that fills with as many tools as the screen fits. The last slot, “More +N”, opens a panel to the left with the rest.",
    scales: "Taller screens show more tools automatically; nothing is cut, it just moves into More.",
    tradeoff: "Which tools are on the rail depends on screen height, so positions can shift between devices.",
    refs: [
      { label: "YouTube — Shorts tool strip (iOS)", url: mobbin("e9abe952-de18-4794-890f-3f1d401e0f55") },
      { label: "Substack — More menu", url: mobbin("66aeee5c-0d86-4ab1-899c-e7b0bdc37eb4") },
    ],
    Component: VerticalPriorityToolbar,
  },
  {
    key: "zones",
    orientation: "Spread",
    name: "10 · Zones by job",
    summary: "Each category has its own home: View top-left, Capture top-right, Analyze on the right edge, Edit along the bottom.",
    scales: "Each zone has its own +N, so a category can grow without pushing the others.",
    tradeoff: "Four clusters on screen cover more of the model, and users must learn where each one lives.",
    refs: [],
    Component: ZonesToolbar,
  },
  {
    key: "thumb",
    orientation: "Spread",
    name: "11 · Thumb zones",
    summary: "Tools sit in the two bottom corners, where thumbs rest on a tablet: View + Capture left, Analyze + Edit right.",
    scales: "Each corner stacks clusters upward; overflow opens toward the centre.",
    tradeoff: "Built for holding the device; on a desk-mounted screen the corners are a reach.",
    refs: [],
    Component: ThumbZonesToolbar,
  },
  {
    key: "radial",
    orientation: "Spread",
    name: "12 · Radial at touch",
    summary: "No permanent toolbar. Press and hold the canvas to open a pie at your finger: pick a category, then a tool.",
    scales: "Every category is one ring, so the set can grow to about 8 categories × 8 tools.",
    tradeoff: "Hidden until pressed, so new users need a hint, and every tool costs two taps.",
    refs: [],
    Component: RadialToolbar,
  },
  {
    key: "context",
    orientation: "Spread",
    name: "13 · Context bar on the model",
    summary: "View and Capture stay as small pills at the top. Pressing the model opens Analyze / Edit tools right where you touched.",
    scales: "Work tools live in tabs inside the bar, so the edges stay calm however many tools there are.",
    tradeoff: "The bar can cover the area you are looking at, and its position changes each time.",
    refs: [],
    Component: ContextBarToolbar,
  },
  {
    key: "split",
    orientation: "Spread",
    name: "14 · View + jaws | Model tools",
    summary: "Two toolbars with clear jobs. Top-left: View tools with the jaw selector under them. Top-right: the tools that work on the model.",
    scales: "Model tools grow behind their own +N; View and jaws stay fixed and small.",
    tradeoff: "Users must learn which side does what; the model toolbar's overflow mixes Analyze, Edit and Capture.",
    refs: [],
    Component: SplitViewModelToolbar,
  },
];

/* ── Page ── */

// Treatment scan, both jaws fully visible
const MODEL_LAYERS = {
  treatment: { upper: 100, lower: 100, upperVisible: true, lowerVisible: true },
};

export default function ToolbarExplorer({ onBack }: { onBack: () => void }) {
  const [optionKey, setOptionKey] = useState(OPTIONS[0].key);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [jaw, setJaw] = useState(2);
  const [viewTool, setViewTool] = useState<string | null>(null);
  const changeOption = (k: string) => {
    setOptionKey(k);
    setViewTool(null);
  };
  const option = OPTIONS.find((o) => o.key === optionKey)!;
  const Toolbar = option.Component;

  const select = (id: string) => setActiveTool((a) => (a === id ? null : id));

  return (
    <div className="h-screen flex flex-col" style={{ background: fl.pageBg, fontFamily: fl.font }}>
      {/* Top bar */}
      <div className="h-[76px] shrink-0 bg-white border-b flex items-center gap-[16px] px-[16px]" style={{ borderColor: fl.borderSubtle }}>
        <button onClick={onBack} className="flex items-center justify-center size-[60px] rounded-[8px] hover:bg-[#f4f4f4] cursor-pointer" title="Home">
          <ArrowLeft size={24} />
        </button>
        <div className="w-px h-[40px]" style={{ background: "rgba(0,0,0,0.23)" }} />
        <p style={{ fontSize: 20, fontWeight: 500, color: fl.textPrimary }}>Toolbar explorer</p>
      </div>

      <div className="flex-1 min-h-0 flex gap-[16px] p-[16px]">
        {/* Real 3D jaw model (same Canvas settings as the View page) */}
        <div className="relative flex-1 min-w-0 rounded-[8px] overflow-hidden" style={{ background: fl.pageBg }}>
          <div className="absolute inset-0">
            <Canvas
              camera={{ position: [0, -2, 4.5], fov: 40, near: 0.01, far: 1000, up: [0, 1, 0] }}
              gl={{
                antialias: true,
                alpha: true,
                preserveDrawingBuffer: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 0.85,
                localClippingEnabled: true,
              }}
              style={{ touchAction: "none", background: "transparent" }}
              dpr={typeof window !== "undefined" ? window.devicePixelRatio : 1}
            >
              <Suspense fallback={null}>
                <JawModelScene
                  selectedView={jaw}
                  layerStates={MODEL_LAYERS}
                  isToolActive={!!activeTool}
                  isPrepQCActive={activeTool === "prepqc"}
                  isTrimActive={activeTool === "trim"}
                  trimSelectedLayer="treatment"
                  monochrome={activeTool === "color" || viewTool === "color"}
                  isOcclusogramActive={activeTool === "occ" || viewTool === "occ"}
                  occlusogramSelectedLayer="treatment"
                />
              </Suspense>
            </Canvas>
          </div>
          <Toolbar key={option.key} active={activeTool} onSelect={select} jaw={jaw}
            onJaw={setJaw}
            viewActive={viewTool}
            onViewSelect={(id) => setViewTool((v) => (v === id ? null : id))}
          />
        </div>
      </div>

      {/* Option switcher — collapsible pill next to the dev element picker (bottom-left) */}
      <OptionSwitcher optionKey={optionKey} onChange={changeOption} activeTool={activeTool} />
    </div>
  );
}

function OptionSwitcher({ optionKey, onChange, activeTool }: { optionKey: string; onChange: (k: string) => void; activeTool: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, open, () => setOpen(false));
  const option = OPTIONS.find((o) => o.key === optionKey)!;
  return (
    <div ref={ref} className="fixed z-40 flex flex-col items-start gap-[8px]" style={{ left: 196, bottom: 12 }}>
      {open && (
        <Card className="p-[8px] w-[280px] max-h-[80vh] overflow-y-auto flex flex-col gap-[8px]">
          {(["Horizontal", "Vertical", "Spread"] as const).map((group) => (
            <div key={group} className="flex flex-col">
              <p className="px-[8px] py-[4px]" style={{ fontFamily: fl.font, fontSize: 12, color: fl.textTertiary, textTransform: "uppercase" }}>{group}</p>
              {OPTIONS.filter((o) => o.orientation === group).map((o) => {
                const sel = o.key === optionKey;
                return (
                  <button
                    key={o.key}
                    onClick={() => {
                      onChange(o.key);
                      setOpen(false);
                    }}
                    className="flex items-center h-[44px] px-[8px] rounded-[6px] cursor-pointer hover:bg-[#f4f4f4] text-left"
                    style={{ background: sel ? ACTIVE_BG : undefined, fontFamily: fl.font, fontSize: 15, color: fl.textPrimary }}
                  >
                    {o.name}
                  </button>
                );
              })}
            </div>
          ))}
        </Card>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-[8px] h-[42px] px-[16px] rounded-full bg-white cursor-pointer"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.15)", fontFamily: fl.font, fontSize: 14, color: fl.textPrimary }}
      >
        <span>{option.name}</span>
        <span style={{ color: fl.textTertiary }}>·</span>
        <span style={{ color: activeTool ? fl.focus : fl.textTertiary }}>{activeTool ? toolById(activeTool).label : "No tool"}</span>
        <ChevronUp size={16} style={{ transform: open ? "none" : "rotate(180deg)", transition: "transform 150ms" }} />
      </button>
    </div>
  );
}
