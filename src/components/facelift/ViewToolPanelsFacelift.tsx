import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Pointer } from "lucide-react";
import { fl } from "./faceliftStyles";
import { color, radius } from "../../design-system/tokens";
import iconCheck from "../../assets/facelift/view/ml-check.svg";
import iconEye from "../../assets/facelift/view/ml-eye.svg";
import iconTrash from "../../assets/facelift/view/ml-trash.svg";
import iconChevronLeft from "../../assets/facelift/view/ml-chevron-left.svg";
import iconChevronRight from "../../assets/facelift/view/ml-chevron-right.svg";
import iconDetect from "../../assets/facelift/view/ml-detect.svg";
import iconManual from "../../assets/facelift/view/ml-manual.svg";
import iconUndo from "../../assets/facelift/view/ml-undo.svg";
import iconClear from "../../assets/facelift/view/ml-clear.svg";
import iconTrimClose from "../../assets/facelift/view/tr-close.svg";
import iconTrimCut from "../../assets/facelift/view/tr-cut.svg";
import iconTrimUndo from "../../assets/facelift/view/tr-undo.svg";
import iconPeClose from "../../assets/facelift/view/pe-close.svg";
import iconPeLasso from "../../assets/facelift/view/pe-lasso.svg";
import iconPeLassoActive from "../../assets/facelift/view/pe-lasso-active.svg";
import iconPeWand from "../../assets/facelift/view/pe-wand.svg";
import iconPeWandDisabled from "../../assets/facelift/view/pe-wand-disabled.svg";
import iconPeUndo from "../../assets/facelift/view/pe-undo.svg";

/**
 * View-page tool panels for the facelift UI (Figma Web-core › View page):
 * - ToolHintFacelift      — instruction toast, top center ("Toast", 344:27160)
 * - MarginLinePanelFacelift — bottom-left "Marginline" panel (344:27437)
 * - TrimPanelFacelift     — bottom-left "Trim tool" panel (354:61569)
 * - PrepEditPanelFacelift — Scan page "Prep editing" panel (354:59851)
 */

const PANEL_WIDTH = 331; // same width as the layers panel above it
const ACTIVE_BG = "#e5f5fb"; // Figma selected-row fill (Mark manually on, Pre-Treatment row)

const card: CSSProperties = {
  width: PANEL_WIDTH,
  background: fl.surface,
  borderRadius: radius.md,
  border: "1px solid rgba(0,0,0,0.1)",
  filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.13))",
};

const text = (size: number, c: string = fl.textPrimary, weight = 400): CSSProperties => ({
  fontFamily: fl.font, fontSize: size, fontWeight: weight, color: c, lineHeight: size >= 20 ? "32px" : "28px",
});

// ── Instruction toast ────────────────────────────────────────────────────────
export function ToolHintFacelift({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-[12px] px-[16px] py-[12px] whitespace-nowrap"
      style={{ background: fl.surface, borderRadius: radius.md, filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.13))", ...text(16) }}
    >
      <Pointer size={24} strokeWidth={1.5} color={fl.textPrimary} aria-hidden />
      <span>{children}</span>
    </div>
  );
}

// ── Shared buttons ───────────────────────────────────────────────────────────
function IconButton({ icon, label, onClick, disabled }: { icon: string; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-[48px] flex items-center justify-center rounded-[8px] hover:bg-black/5 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      <img src={icon} alt="" className="size-[32px]" />
    </button>
  );
}

function ActionButton({ icon, label, onClick, disabled, active, danger, flex }: {
  icon: ReactNode; label: string; onClick?: () => void; disabled?: boolean; active?: boolean; danger?: boolean; flex?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={`h-[60px] min-w-[72px] px-[16px] flex items-center justify-center gap-[8px] rounded-[8px] cursor-pointer disabled:cursor-default transition-colors ${flex ? "flex-1" : "w-full"}`}
      style={{
        border: `2px solid ${active ? "transparent" : "rgba(0,0,0,0.09)"}`,
        background: active ? ACTIVE_BG : fl.surface,
        ...text(18, disabled ? fl.disabledText : danger ? color.danger : active ? color.primary : fl.textPrimary),
      }}
    >
      <span style={{ opacity: disabled ? 0.3 : 1, display: "flex" }}>{icon}</span>
      {label}
    </button>
  );
}

// ── Margin line ──────────────────────────────────────────────────────────────
type MarginMark = "detected" | "manual";

export function MarginLinePanelFacelift({
  teeth,
  tooth,
  onToothChange,
  onDone,
  onLinesChange,
}: {
  teeth: string[];
  tooth: string;
  onToothChange: (tooth: string) => void;
  onDone?: () => void;
  /** Teeth whose margin line should be drawn on the 3D model (empty while hidden). */
  onLinesChange?: (teeth: string[]) => void;
}) {
  const [marks, setMarks] = useState<Record<string, MarginMark>>({});
  const [history, setHistory] = useState<{ tooth: string; prev?: MarginMark }[]>([]);
  const [manual, setManual] = useState(false);
  const [visible, setVisible] = useState(true);

  const idx = Math.max(0, teeth.indexOf(tooth));
  const current = marks[tooth];
  const anyMarks = Object.keys(marks).length > 0;

  useEffect(() => {
    // All marked teeth, not only this jaw's: the scene draws each ring on its own arch
    onLinesChange?.(visible ? Object.keys(marks) : []);
  }, [marks, visible, onLinesChange]);

  const setMark = (m: MarginMark | undefined) => {
    setHistory(h => [...h, { tooth, prev: marks[tooth] }]);
    setMarks(prev => {
      const next = { ...prev };
      if (m) next[tooth] = m; else delete next[tooth];
      return next;
    });
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory(h => h.slice(0, -1));
    setMarks(prev => {
      const next = { ...prev };
      if (last.prev) next[last.tooth] = last.prev; else delete next[last.tooth];
      return next;
    });
    onToothChange(last.tooth);
  };
  const step = (d: number) => { setManual(false); onToothChange(teeth[(idx + d + teeth.length) % teeth.length]); };

  const status =
    current === "detected" ? "Margin detected" :
    current === "manual" ? "Margin marked manually" :
    manual ? "Tap along the margin to mark it" : null;

  return (
    <div style={card} className="flex flex-col px-[24px] pt-[8px] pb-[24px] gap-[12px]" data-name="Margin line panel">
      <div className="h-[60px] flex items-center justify-between">
        <span style={text(20, fl.textPrimary, 500)}>Margin line</span>
        <div className="flex gap-[4px]">
          <IconButton icon={iconCheck} label="Done" onClick={onDone} />
          <IconButton icon={iconEye} label={visible ? "Hide margin lines" : "Show margin lines"} onClick={() => setVisible(v => !v)} disabled={!anyMarks} />
          <IconButton icon={iconTrash} label="Delete all margin lines" onClick={() => { setMarks({}); setHistory([]); setManual(false); }} disabled={!anyMarks} />
        </div>
      </div>

      {/* Tooth stepper */}
      <div className="flex items-center gap-[4px] p-[4px] rounded-[8px]" style={{ background: fl.fieldBg }}>
        <button type="button" aria-label="Previous tooth" onClick={() => step(-1)} className="size-[60px] flex items-center justify-center rounded-[8px] hover:bg-black/5 cursor-pointer">
          <img src={iconChevronLeft} alt="" className="size-[24px]" />
        </button>
        <div className="flex-1 h-[60px] flex flex-col items-center justify-center" style={{ borderLeft: `1px solid ${fl.borderSubtle}`, borderRight: `1px solid ${fl.borderSubtle}` }}>
          <span className="underline" style={text(18, fl.textPrimary, 500)}>Tooth {tooth}</span>
          {status && <span style={{ ...text(12, current ? color.primary : fl.textSecondary), lineHeight: "16px" }}>{status}</span>}
        </div>
        <button type="button" aria-label="Next tooth" onClick={() => step(1)} className="size-[60px] flex items-center justify-center rounded-[8px] hover:bg-black/5 cursor-pointer">
          <img src={iconChevronRight} alt="" className="size-[24px]" />
        </button>
      </div>

      <div className="flex flex-col gap-[8px]">
        <ActionButton
          icon={<img src={iconDetect} alt="" className="size-[24px]" />}
          label="Detect margin"
          disabled={current === "detected"}
          onClick={() => { setManual(false); setMark("detected"); }}
        />
        <ActionButton
          icon={<img src={iconManual} alt="" className="size-[24px]" />}
          label="Mark manually"
          active={manual}
          onClick={() => {
            if (manual) { setManual(false); return; }
            setManual(true);
            setMark("manual");
          }}
        />
      </div>

      <div className="flex gap-[8px]">
        <ActionButton flex icon={<img src={iconUndo} alt="" className="size-[24px]" />} label="Undo" disabled={history.length === 0} onClick={undo} />
        <ActionButton flex danger icon={<img src={iconClear} alt="" className="size-[24px]" />} label="Clear" disabled={!current} onClick={() => { setManual(false); setMark(undefined); }} />
      </div>
    </div>
  );
}

// ── Trim (Figma 354:61569) ───────────────────────────────────────────────────
const TRIM_ROW_TEXT = "#3e3d40"; // Figma Gray-80

export function TrimPanelFacelift({ onClose, onConfirm, onUndo }: {
  layerLabel?: string; onClose: () => void; onConfirm?: () => void; onUndo?: () => void;
}) {
  const [trims, setTrims] = useState(0);
  const row = "h-[60px] p-[12px] flex items-center gap-[8px] w-full text-left rounded-[8px] hover:bg-black/5 cursor-pointer disabled:cursor-default disabled:hover:bg-transparent";

  return (
    <div
      className="flex flex-col p-[4px] w-[302px]"
      style={{ background: fl.surface, border: "1px solid rgba(0,0,0,0.09)", borderRadius: radius.md }}
      data-name="Trim tool"
    >
      <div className="flex flex-col h-[60px] w-full">
        <div className="flex-1 flex items-center gap-[8px] p-[12px]">
          <span className="flex-1 truncate" style={text(20, fl.textPrimary, 500)}>Trim tool</span>
          <button type="button" aria-label="Close trim tool" onClick={onClose} className="size-[32px] shrink-0 rounded-[8px] hover:bg-black/5 cursor-pointer">
            <img src={iconTrimClose} alt="" width={32} height={32} />
          </button>
        </div>
        <div className="h-[8px] relative w-full shrink-0">
          <div className="absolute left-0 right-0 top-[3px] h-px" style={{ background: "rgba(0,0,0,0.09)" }} />
        </div>
      </div>
      <button type="button" className={row} onClick={() => { setTrims(t => t + 1); onConfirm?.(); }} style={text(18, TRIM_ROW_TEXT)}>
        <img src={iconTrimCut} alt="" width={20} height={20} className="shrink-0" />
        <span className="flex-1 truncate">Confirm trim</span>
      </button>
      <button
        type="button"
        className={row}
        disabled={trims === 0}
        onClick={() => { setTrims(t => Math.max(0, t - 1)); onUndo?.(); }}
        style={text(18, trims === 0 ? fl.disabledText : fl.textPrimary)}
      >
        <img src={iconTrimUndo} alt="" width={20} height={20} className="shrink-0" style={{ opacity: trims === 0 ? 0.35 : 1 }} />
        <span className="flex-1 truncate">Undo</span>
      </button>
    </div>
  );
}

// ── Prep editing (Figma 354:59851) ───────────────────────────────────────────
// Default → Variant4 (lasso active, user outlines the area) → Variant2 (selection
// being finalised, Rescan disabled) → Variant3 (area selected, Rescan enabled).
type PrepEditState = "idle" | "selecting" | "pending" | "selected";

const peButton = "h-[60px] min-w-[72px] w-full px-[16px] flex items-center justify-center gap-[8px] rounded-[8px] cursor-pointer disabled:cursor-default transition-colors";
const PE_HIGHLIGHT_BG = "#e6f7ff";     // background-highlight-blue
const PE_HIGHLIGHT_BORDER = "#d1f1ff"; // border-highlight-blue
const PE_HIGHLIGHT_TEXT = "#005780";   // text-on-highlight-blue
const PE_SELECT_SETTLE_MS = 600;

export function PrepEditPanelFacelift({ onClose, onRescan }: { onClose: () => void; onRescan?: () => void }) {
  const [state, setState] = useState<PrepEditState>("idle");
  const outline = { border: "2px solid rgba(0,0,0,0.09)", background: fl.surface, ...text(18) };

  useEffect(() => {
    if (state !== "pending") return;
    const id = window.setTimeout(() => setState("selected"), PE_SELECT_SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <div
      className="flex flex-col items-center gap-[24px] w-[373px] px-[24px] pt-[8px] pb-[24px]"
      style={{ background: fl.surface, borderRadius: radius.xl }}
      data-name="Prep edit"
    >
      <div className="flex flex-col gap-[8px] w-full">
        <div className="h-[60px] flex items-center gap-[16px] w-full">
          <span className="flex-1 truncate" style={text(20, fl.textPrimary, 500)}>Prep editing</span>
          <button type="button" aria-label="Close prep editing" onClick={onClose} className="size-[32px] shrink-0 rounded-[8px] hover:bg-black/5 cursor-pointer">
            <img src={iconPeClose} alt="" width={32} height={32} />
          </button>
        </div>
        <p style={text(18, fl.textSecondary)}>Select the area you would like<br />to rescan.</p>
      </div>

      <div className="flex flex-col gap-[16px] w-full">
        {state === "idle" && (
          <button type="button" className={peButton} style={outline} onClick={() => setState("selecting")}>
            <img src={iconPeLasso} alt="" width={19.3947} height={18.3538} className="shrink-0" />
            Select and rescan
          </button>
        )}
        {state === "selecting" && (
          <button
            type="button"
            className={peButton}
            aria-pressed
            title="Outline the area on the model"
            style={{ border: `2px solid ${PE_HIGHLIGHT_BORDER}`, background: PE_HIGHLIGHT_BG, ...text(18, PE_HIGHLIGHT_TEXT) }}
            onClick={() => setState("pending")}
          >
            <img src={iconPeLassoActive} alt="" width={19.3947} height={18.3538} className="shrink-0" />
            Select and rescan
          </button>
        )}
        {state === "pending" && (
          <button type="button" className={peButton} disabled style={{ background: "rgba(0,0,0,0.04)", border: "none", ...text(18, fl.disabledText) }}>
            <img src={iconPeWandDisabled} alt="" width={24} height={24} className="shrink-0" />
            Rescan
          </button>
        )}
        {state === "selected" && (
          <button
            type="button"
            className={peButton}
            style={{ background: color.primary, border: "none", ...text(18, "#ffffff") }}
            onClick={() => { onRescan?.(); setState("idle"); }}
          >
            <img src={iconPeWand} alt="" width={24} height={24} className="shrink-0" />
            Rescan
          </button>
        )}
        {(state === "pending" || state === "selected") && (
          <button type="button" className={peButton} style={outline} onClick={() => setState("idle")}>
            <img src={iconPeUndo} alt="" width={24} height={24} className="shrink-0" />
            Undo Selection
          </button>
        )}
      </div>
    </div>
  );
}
