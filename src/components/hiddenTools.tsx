// ─── The hidden tools ─────────────────────────────────────────────────────────
// Single source of truth for every toolbar option except T+2, which keeps its own
// minimal 20px list icons. Icons are the Figma exports in
// src/assets/hidden-menu-v3 — same artwork, same sizing, everywhere.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Switch } from "./ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

import imgDeleteSegment from "../assets/hidden-menu-v3/icon-delete-segment.png";
import imgTrim          from "../assets/hidden-menu-v3/icon-trim.png";
import imgApplianceScan from "../assets/hidden-menu-v3/icon-appliance-scan.png";
import imgSalivaDetect  from "../assets/hidden-menu-v3/icon-saliva-detection.png";
import imgGuideScan     from "../assets/hidden-menu-v3/icon-guide-scan.svg";

export interface HiddenTool {
  id: string;
  label: string;
  img: string;
}

// Delete segment sits last everywhere — it is the destructive one. Guide scan is
// the newest tool, and the one that shows how each option absorbs another.
export const HIDDEN_TOOLS: HiddenTool[] = [
  { id: "guide-scan",     label: "Guide scan",       img: imgGuideScan     },
  { id: "trim",           label: "Trim",             img: imgTrim          },
  { id: "appliance-scan", label: "Appliance scan",   img: imgApplianceScan },
  { id: "saliva-detect",  label: "Saliva detection", img: imgSalivaDetect  },
  { id: "delete-segment", label: "Delete segment",   img: imgDeleteSegment },
];

export const findHiddenTool = (id: string | null) =>
  HIDDEN_TOOLS.find(t => t.id === id) ?? null;

/** Toolbar-sized glyph — scaled to fit a 40px box so mixed aspect ratios read as one set */
export const hiddenToolIcon = (tool: HiddenTool, size = 40) => (
  <img
    src={tool.img}
    alt={tool.label}
    style={{ maxWidth: size, maxHeight: size, width: "auto", height: "auto", objectFit: "contain" }}
  />
);

/** Menu-sized glyph for the dark dropdown */
export const hiddenToolMenuIcon = (tool: HiddenTool) => hiddenToolIcon(tool, 24);

/**
 * T+7 moves the two scan settings out of the toolbar into switches pinned to the
 * bottom-right of the screen. `onWhenActive: false` flips the switch sense so the
 * label reads as the feature ("Saliva detection" on = the disable tool is off).
 */
export const CORNER_TOGGLES: { id: string; label: string; onWhenActive: boolean }[] = [
  { id: "appliance-scan", label: "Appliance scan",  onWhenActive: true  },
  { id: "saliva-detect",  label: "Saliva detection", onWhenActive: false },
];

export function CornerToggles({
  isActive,
  setActive,
}: {
  isActive: (id: string) => boolean;
  setActive: (id: string, on: boolean) => void;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-1 rounded-[12px] bg-white p-3 shadow-[0_6px_20px_rgba(0,0,0,0.15)] min-w-[268px]">
      {CORNER_TOGGLES.map(toggle => {
        const tool = findHiddenTool(toggle.id);
        const toolOn = isActive(toggle.id);
        const checked = toggle.onWhenActive ? toolOn : !toolOn;
        return (
          <label key={toggle.id} className="flex cursor-pointer items-center gap-3 rounded-[8px] px-1 py-2 hover:bg-black/[0.03]">
            <span className="flex size-7 shrink-0 items-center justify-center">
              {tool && hiddenToolIcon(tool, 26)}
            </span>
            <span className="flex-1 text-[16px] leading-[20px] text-[#121212]">{toggle.label}</span>
            <Switch
              checked={checked}
              onCheckedChange={next => setActive(toggle.id, toggle.onWhenActive ? next : !next)}
            />
          </label>
        );
      })}
    </div>,
    document.body,
  );
}

// ─── T+0 — today's behaviour ──────────────────────────────────────────────────
// The tools live nowhere on screen; a press on the scan opens a list where the
// finger landed. Kept as the baseline the other options are measured against.

import imgListDelete    from "../assets/hidden-menu-v2/icon-delete-segment.svg";
import imgListTrim      from "../assets/hidden-menu-v2/icon-trim.svg";
import imgListAppliance from "../assets/hidden-menu-v2/icon-appliance-scan.svg";
import imgListSaliva    from "../assets/hidden-menu-v2/icon-saliva-detection.svg";

const PRESS_MENU_ITEMS = [
  { id: "trim",           label: "Trim",             icon: imgListTrim,      danger: false },
  { id: "appliance-scan", label: "Appliance scan",   icon: imgListAppliance, danger: false },
  { id: "saliva-detect",  label: "Saliva detection", icon: imgListSaliva,    danger: false },
  { id: "delete-segment", label: "Delete segment",   icon: imgListDelete,    danger: true  },
];

const PRESS_MENU_WIDTH = 288;
const PRESS_HOLD_MS = 450;

/** Long-press anywhere on the scan to open the menu at that point — T+0 only */
export function PressHiddenMenu({ onPick }: { onPick: (id: string) => void }) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    let start: { x: number; y: number } | null = null;
    const cancel = () => {
      if (timer) window.clearTimeout(timer);
      timer = undefined;
      start = null;
    };
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("[data-hidden-menu]")) return;
      setPoint(null);
      if (el?.closest?.("[data-toolbar]")) return;
      start = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => setPoint({ x: e.clientX, y: e.clientY }), PRESS_HOLD_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) cancel();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", cancel);
    document.addEventListener("pointercancel", cancel);
    return () => {
      cancel();
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", cancel);
      document.removeEventListener("pointercancel", cancel);
    };
  }, []);

  if (!point || typeof document === "undefined") return null;

  const height = PRESS_MENU_ITEMS.length * 56 + 8;
  const left = Math.min(point.x, window.innerWidth - PRESS_MENU_WIDTH - 8);
  const top = Math.min(point.y, window.innerHeight - height - 8);

  return createPortal(
    <div
      data-hidden-menu
      className="fixed z-[120] flex flex-col bg-white p-1"
      style={{
        left,
        top,
        width: PRESS_MENU_WIDTH,
        borderRadius: 8,
        border: "1px solid rgba(0,0,0,0.09)",
        boxShadow: "0px 2px 6px rgba(0,0,0,0.13)",
      }}
    >
      {PRESS_MENU_ITEMS.map(item => (
        <button
          key={item.id}
          onClick={() => { onPick(item.id); setPoint(null); }}
          className="flex gap-3 items-center px-3 w-full text-left hover:bg-gray-50 transition-colors duration-150"
          style={{ borderRadius: 8, height: 56 }}
        >
          <img src={item.icon} alt={item.label} className="shrink-0" style={{ width: 20, height: 20, objectFit: "contain" }} />
          <span
            className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
            style={{
              fontFamily: "Roboto, sans-serif",
              fontSize: 18,
              lineHeight: "28px",
              color: item.danger ? "#d43f58" : "#121212",
            }}
          >
            {item.label}
          </span>
        </button>
      ))}
    </div>,
    document.body,
  );
}

/** Tools that ask for confirmation before they turn on */
export const CONFIRM_TOOLS: Record<string, string> = {
  "delete-segment": "Are you sure you want to permanently delete this scan segment?",
};

/**
 * Confirm dialog shown before a destructive tool is activated.
 * Rendered by both toolbars so the wording and buttons stay identical.
 */
export function ConfirmToolDialog({
  message,
  onConfirm,
  onCancel,
}: {
  message: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AlertDialog open={!!message} onOpenChange={open => { if (!open) onCancel(); }}>
      <AlertDialogContent className="max-w-[440px] rounded-[16px] p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[20px] leading-[28px] text-[#121212]">
            {message}
          </AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-2">
          <AlertDialogCancel className="h-[48px] min-w-[104px] rounded-[8px] text-[18px]">
            No
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="h-[48px] min-w-[104px] rounded-[8px] bg-[#D43F58] text-[18px] text-white hover:bg-[#bd3549]"
          >
            Yes
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
