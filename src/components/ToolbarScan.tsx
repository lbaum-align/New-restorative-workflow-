import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpDown, Check, ChevronDown, SquarePen } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import CollapseButton from "../imports/CollapseButton";
import IconsMonochrome from "../imports/IconsMonochrome";
import IconsLiveFeedback from "../imports/IconsLiveFeedback";
import IconsPrepEdit from "../imports/IconsPrepEdit";
import IconsSwapScans from "../imports/IconsSwapScans";
import IconsUndo from "../imports/IconsUndo";
import PrepCopilotButton from "./prep-copilot/PrepCopilotButton";
import { Switch } from "./ui/switch";
import { UndoToast, useUndoToast } from "./UndoToast";
import type { ScanSnapshot } from "../hooks/useUndoHistory";

// The shared tool set — same icons and labels in every option
import { HIDDEN_TOOLS, findHiddenTool, hiddenToolIcon, hiddenToolMenuIcon, CONFIRM_TOOLS, ConfirmToolDialog, CORNER_TOGGLES, CornerToggles, PressHiddenMenu, type HiddenTool } from "./hiddenTools";

// The T+6 list uses the consistent 32×32 / 1.5px-stroke icons from Figma
import imgVMenuDelete    from "../assets/hidden-menu-v3/icon-delete-segment-32.svg";
import imgVMenuUndo      from "../assets/hidden-menu-v3/icon-undo-32.svg";
import imgVMenuAppliance from "../assets/hidden-menu-v3/icon-appliance-scan-32.svg";
import imgVMenuSaliva    from "../assets/hidden-menu-v3/icon-saliva-detection-32.svg";
import imgVMenuGuide     from "../assets/hidden-menu-v3/icon-guide-scan-32.svg";
import imgVMenuFeedback  from "../assets/hidden-menu-v3/icon-feedback-32.svg";


// ─── T+6 vertical dropdown — 3 toggles then delete segment at the bottom
// scan-feedback is toolbar-only; it is not in this menu
const VERTICAL_MENU_TOGGLES = [
  { id: "guide-scan",     label: "Guided scan",     icon: imgVMenuGuide     },
  { id: "saliva-detect",  label: "Saliva detection",icon: imgVMenuSaliva    },
  { id: "appliance-scan", label: "Appliance scan",  icon: imgVMenuAppliance },
];

// ─── T+7 ribbon: category tabs above the tool row ────────────────────────────
export type ToolbarCategoryId = "view" | "edit" | "scan";
const TOOLBAR_CATEGORIES: { id: ToolbarCategoryId; label: string }[] = [
  { id: "view", label: "View" },
  { id: "edit", label: "Edit" },
  { id: "scan", label: "Scan" },
];

/**
 * The running order of the tools, shared by every option: what you are looking
 * at, what you are editing, then what changes the scan. T+2 draws a divider
 * between the groups, T+7 turns them into tabs, the others just follow the order.
 * Numbers are primary tool ids; strings are hidden-tool ids.
 */
export const TOOL_GROUPS: { id: ToolbarCategoryId; items: (number | string)[] }[] = [
  { id: "view", items: [0, 1, "saliva-detect"] },
  { id: "edit", items: [2, "trim", 3, 4, 5] },
];

/** The hidden tools in that same order — used by every menu surface */
export const ORDERED_HIDDEN_TOOLS: HiddenTool[] = TOOL_GROUPS
  .flatMap(group => group.items)
  .filter((item): item is string => typeof item === "string")
  .map(id => findHiddenTool(id))
  .filter((tool): tool is HiddenTool => !!tool);

/** The items of one group, for the T+7 tabs */
export const groupItems = (id: ToolbarCategoryId) => TOOL_GROUPS.find(g => g.id === id)?.items ?? [];

/**
 * Displayed option number → internal layout id. The layouts kept their original
 * ids; this table is the running order the options are presented in.
 */
export const OPTION_BEHAVIOR: Record<number, number> = { 0: 0, 1: 8, 2: 11, 3: 9, 4: 4, 5: 1, 6: 2, 7: 12, 8: 6, 9: 10, 10: 3, 11: 13, 12: 14, 13: 15, 14: 16, 15: 17 };

/** T+0 … T+15 */
export type ToolbarMenuOption = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

// Scan Assist icon: target/crosshair with wand hint
const IconScanAssist = () => (
  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
    <circle cx="22" cy="22" r="10" stroke="#3E3D40" strokeWidth="2" />
    <circle cx="22" cy="22" r="4" fill="#3E3D40" />
    <line x1="22" y1="4" x2="22" y2="10" stroke="#3E3D40" strokeWidth="2" strokeLinecap="round" />
    <line x1="22" y1="34" x2="22" y2="40" stroke="#3E3D40" strokeWidth="2" strokeLinecap="round" />
    <line x1="4" y1="22" x2="10" y2="22" stroke="#3E3D40" strokeWidth="2" strokeLinecap="round" />
    <line x1="34" y1="22" x2="40" y2="22" stroke="#3E3D40" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// ─── Split tool (main button + chevron dropdown) — used by the hidden split option
type SplitToolId = "prep-edit" | "trim" | "swap";
const splitTrim = findHiddenTool("trim")!;
const SPLIT_TOOLS: { id: SplitToolId; label: string; icon: ReactNode; menuIcon: ReactNode }[] = [
  { id: "prep-edit", label: "Prep edit",   icon: <IconsPrepEdit />,          menuIcon: <SquarePen className="size-5 text-white" strokeWidth={1.75} /> },
  { id: "trim",      label: splitTrim.label, icon: hiddenToolIcon(splitTrim), menuIcon: hiddenToolMenuIcon(splitTrim) },
  { id: "swap",      label: "Swap arches",  icon: <IconsSwapScans />,        menuIcon: <ArrowUpDown className="size-5 text-white" strokeWidth={1.75} /> },
];
// Split option: these two sit in the toolbar by default…
const T7_DEFAULT_TOOLS = HIDDEN_TOOLS.filter(t => t.id === "appliance-scan" || t.id === "saliva-detect");
// …and this one lives in the chevron dropdown alongside the split tools
const T7_MORE_TOOLS = HIDDEN_TOOLS.filter(t => t.id === "delete-segment");

export interface ToolbarMenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  checked: boolean;
  onSelect: () => void;
}

/** Dark dropdown (Figma-style) used by the T+7 split tools and "⋮" menu */
export function ToolbarDarkMenu({ trigger, items, align = "start" }: { trigger: ReactNode; items: ToolbarMenuItem[]; align?: "start" | "end" }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        sideOffset={8}
        className="z-[100] min-w-[280px] rounded-[16px] border-0 bg-[#1e1e1e] p-2 text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
      >
        {items.map(item => (
          <DropdownMenuItem
            key={item.id}
            onSelect={item.onSelect}
            className="h-[56px] cursor-pointer gap-3 rounded-[10px] px-4 text-[18px] text-white focus:bg-white/10 focus:text-white"
          >
            <span className="flex w-5 items-center justify-center">
              {item.checked && <Check className="size-5 text-white" strokeWidth={2} />}
            </span>
            <span className="flex size-6 items-center justify-center">{item.icon}</span>
            <span className="flex-1 whitespace-nowrap">{item.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface ToolbarScanProps {
  onPrepEditChange?: (isOpen: boolean) => void;
  onCopilotChange?: (isActive: boolean) => void;
  onCollapseChange?: (isCollapsed: boolean) => void;
  onAnyToolActiveChange?: (isActive: boolean) => void;
  onMonochromeChange?: (isMonochrome: boolean) => void;
  onFeedbackChange?: (isActive: boolean) => void;
  onGuideScanChange?: (isActive: boolean) => void;
  onUndoPanelOpenChange?: (isOpen: boolean, closeHandler?: () => void) => void;
  undoState?: {
    canUndo: boolean;
    canRedo: boolean;
    stepInfo: string;
    lastLabel: string;
    past: ScanSnapshot[];
    future: ScanSnapshot[];
  };
  onUndo?: (action: "undo" | "redo" | "accept") => void;
  undoVariant?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  hideCopilot?: boolean;
  copilotActive?: boolean;
  /**
   * The option number shown on the badge — see OPTION_BEHAVIOR for what each renders:
   * Ordered as the options are presented, each answering the previous one's weakness:
   * 0 = today: toolbar plus collapse only, tools reachable by pressing on the scan
   * 1 = no hidden menu at all; every tool sits inline and the toolbar simply runs longer
   * 2 = the same inline buttons, grouped and separated by dividers
   * 3 = same buttons, but the two scan settings move to switches in the bottom-right corner
   * 4 = "⋮" opens a flyout row of tools that stays open after a selection
   * 5 = same flyout, but it closes on select and the chosen tool joins the toolbar itself
   * 6 = "⋮" opens a vertical list dropdown (minimal list icons, scan settings as switches)
   * 7 = the same dropdown, with Undo moved off the toolbar into it
   * 8 = ribbon: category tabs above the tool row
   * 9 = vertical rail down the right edge, labels beside the icons when expanded
   * 10 = no trigger at all; expanding the toolbar reveals the extra tools along with the labels
   */
  menuOption?: ToolbarMenuOption;
  /** H on the scan page hides the option badges along with the other floating panels */
  showBadge?: boolean;
  showScanAssistButton?: boolean;
  scanAssistEnabled?: boolean;
  onScanAssistChange?: (v: boolean) => void;
  scanAssistOption?: 1 | 2 | 3;
}

export function ToolbarScan({
  onPrepEditChange,
  onCopilotChange,
  onCollapseChange,
  onAnyToolActiveChange,
  onMonochromeChange,
  onUndoPanelOpenChange,
  undoState,
  onUndo,
  undoVariant = 1,
  hideCopilot = false,
  copilotActive,
  menuOption = 1 as ToolbarMenuOption,
  showBadge = true,
  showScanAssistButton = false,
  scanAssistEnabled = true,
  onScanAssistChange,
  scanAssistOption,
  onFeedbackChange,
  onGuideScanChange,
}: ToolbarScanProps = {}) {
  // Displayed option number → the layout it renders
  const rawBehavior = OPTION_BEHAVIOR[menuOption] ?? menuOption;
  // Layout 12 is layout 2's dropdown with Undo moved into it; otherwise the two are the same
  const undoInMenu = rawBehavior === 12;
  const behavior = undoInMenu ? 2 : rawBehavior;
  const [selectedTool, setSelectedTool] = useState<number | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isPrepEditPanelOpen, setIsPrepEditPanelOpen] = useState(false);
  const [isCopilotActive, setIsCopilotActive] = useState(false);
  const [isUndoPanelOpen, setIsUndoPanelOpen] = useState(false);
  const [hiddenMenuOpen, setHiddenMenuOpen] = useState(false);
  // Hidden tools toggle independently — appliance scan and saliva detection can both be on
  const [activeHiddenTools, setActiveHiddenTools] = useState<string[]>([]);
  const [pendingTool, setPendingTool] = useState<string | null>(null);
  const isHiddenToolActive = (id: string | null) => !!id && activeHiddenTools.includes(id);
  const setHiddenToolActive = (id: string, on: boolean) => {
    setActiveHiddenTools(prev => (on ? [...prev.filter(t => t !== id), id] : prev.filter(t => t !== id)));
    if (id === 'guide-scan') {
      onGuideScanChange?.(on);
      if (on) {
        setSelectedTool(prev => { if (prev === 1) { onFeedbackChange?.(false); onAnyToolActiveChange?.(false); } return null; });
      }
    }
  };
  /** Turning a tool on may need confirmation first; turning it off never does */
  const toggleHiddenTool = (id: string) => {
    if (!isHiddenToolActive(id) && CONFIRM_TOOLS[id]) { setPendingTool(id); return; }
    setHiddenToolActive(id, !isHiddenToolActive(id));
  };
  const [activeCategory, setActiveCategory] = useState<ToolbarCategoryId>("view");
  const [splitToolId, setSplitToolId] = useState<SplitToolId>("prep-edit");

  // Sync copilot button highlight when panel is closed from inside the experience
  useEffect(() => {
    if (copilotActive === false && isCopilotActive) {
      setIsCopilotActive(false);
      setSelectedTool(null);
      onAnyToolActiveChange?.(false);
    }
  }, [copilotActive]);

  // Close flyout when switching to an option that doesn't use it
  useEffect(() => {
    setHiddenMenuOpen(false);
  }, [menuOption]);

  // The ribbon keeps the width of its widest tab so switching tabs doesn't resize the toolbar
  const ribbonBodyRef = useRef<HTMLDivElement>(null);
  const [ribbonWidths, setRibbonWidths] = useState({ collapsed: 0, expanded: 0 });
  useLayoutEffect(() => {
    if (behavior !== 6 || !ribbonBodyRef.current) return;
    const width = ribbonBodyRef.current.scrollWidth;
    const key = isCollapsed ? "collapsed" : "expanded";
    setRibbonWidths(prev => (width > prev[key] ? { ...prev, [key]: width } : prev));
  }, [behavior, activeCategory, isCollapsed]);
  const ribbonMinWidth = (isCollapsed ? ribbonWidths.collapsed : ribbonWidths.expanded) || undefined;

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    onCollapseChange?.(next);
  };

  const toast = useUndoToast();

  const tools = [
    { id: 0, component: IconsMonochrome,   label: "Monochrome"   },
    { id: 1, component: IconsLiveFeedback, label: "Feedback"     },
    { id: 2, component: IconsPrepEdit,     label: "Prep edit"    },
    { id: 3, component: IconsSwapScans,    label: "Swap arches"  },
    { id: 4, component: PrepCopilotButton, label: "Prep Copilot", isAI: true },
    { id: 5, component: IconsUndo,         label: "Undo"         },
  ].filter(t => !(t.id === 4 && hideCopilot))
   .filter(t => !(t.id === 1 && isHiddenToolActive('guide-scan')))
   // T+7: Undo lives only in the dropdown
   .filter(t => !(t.id === 5 && undoInMenu));

  const handleToolClick = (toolId: number) => {
    const isCurrentlyActive =
      (toolId === 2 && isPrepEditPanelOpen) ||
      (toolId === 4 && isCopilotActive)     ||
      (toolId === 5 && isUndoPanelOpen)     ||
      (toolId !== 2 && toolId !== 4 && toolId !== 5 && selectedTool === toolId);

    setIsPrepEditPanelOpen(false); onPrepEditChange?.(false);
    setIsCopilotActive(false);     onCopilotChange?.(false);
    setIsUndoPanelOpen(false);     onUndoPanelOpenChange?.(false);

    if (isCurrentlyActive) {
      setSelectedTool(null);
      onAnyToolActiveChange?.(false);
      onMonochromeChange?.(false);
      onFeedbackChange?.(false);
    } else {
      setSelectedTool(toolId);
      onAnyToolActiveChange?.(true);
      onMonochromeChange?.(toolId === 0 || toolId === 5);
      onFeedbackChange?.(toolId === 1);
      if (toolId === 2) { setIsPrepEditPanelOpen(true); onPrepEditChange?.(true); }
      else if (toolId === 4) { setIsCopilotActive(true); onCopilotChange?.(true); }
      else if (toolId === 5) { setIsUndoPanelOpen(true); onUndoPanelOpenChange?.(true, handleUndoPanelClose); }
    }
  };

  const isButtonActive = (toolId: number) => {
    if (toolId === 0) return selectedTool === 0 || isUndoPanelOpen;
    if (toolId === 2) return isPrepEditPanelOpen;
    if (toolId === 4) return isCopilotActive;
    if (toolId === 5) return isUndoPanelOpen;
    return selectedTool === toolId;
  };

  const handleUndoPanelClose = () => {
    setIsUndoPanelOpen(false);
    setSelectedTool(null);
    onAnyToolActiveChange?.(false);
    onUndoPanelOpenChange?.(false);
  };

  const handleHiddenToolClick = (toolId: string) => {
    toggleHiddenTool(toolId);
    if (behavior !== 4) setHiddenMenuOpen(false);
  };

  // ─── Shared button renderer for primary tools ─────────────────────────────
  const renderToolButton = (tool: typeof tools[number]) => {
    const isSelected = isButtonActive(tool.id);
    const isDisabled = false;
    return (
      <motion.div
        key={tool.id}
        className="flex flex-col items-center justify-center relative"
        layout initial={false}
        transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
      >
        <button
          onClick={() => !isDisabled && handleToolClick(tool.id)}
          className={`w-[60px] h-[60px] rounded-[10px] flex items-center justify-center transition-all duration-200 ${
            tool.isAI
              ? isSelected
                ? "shadow-[0_0_16px_rgba(0,200,220,0.35)]"
                : "bg-white hover:shadow-[0_0_12px_rgba(0,200,220,0.25)]"
              : isSelected
              ? "bg-[#dff5fc] border border-[#00adef]"
              : "bg-white hover:bg-gray-50"
          } active:scale-95 active:shadow-inner`}
          style={tool.isAI && isSelected ? { background: "linear-gradient(135deg, #A6E2F9 0%, #D4BCFA 100%)" } : undefined}
        >
          <div className="w-[48px] h-[48px] flex items-center justify-center">
            <tool.component />
          </div>
        </button>
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.p
              key="label"
              className={`text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words ${isSelected ? "text-[#408DC1]" : "text-black"}`}
              initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
            >
              {tool.label}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  // ─── Renderer for toggle-style secondary tools (hidden menu, T+7 categories) ─
  const renderToggleTool = (key: string, label: string, icon: ReactNode, isActive: boolean, onClick: () => void) => (
    <motion.div
      key={key}
      className="flex flex-col items-center justify-center relative"
      layout initial={false}
      transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
    >
      <button
        onClick={onClick}
        className={`w-[60px] h-[60px] rounded-[10px] flex items-center justify-center transition-all duration-200 ${
          isActive ? "bg-[#dff5fc] border border-[#00adef]" : "bg-transparent hover:bg-gray-100"
        } active:scale-95 active:shadow-inner`}
      >
        <div className="w-[48px] h-[48px] flex items-center justify-center">
          {icon}
        </div>
      </button>
      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.p
            key="label"
            className={`text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words ${isActive ? "text-[#408DC1]" : "text-black"}`}
            initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
          >
            {label}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );

  const renderHiddenMenuButton = (tool: HiddenTool) =>
    renderToggleTool(tool.id, tool.label, hiddenToolIcon(tool), isHiddenToolActive(tool.id), () => handleHiddenToolClick(tool.id));

  // ─── T+7: tools for the active category ───────────────────────────────────
  const categoryHasActiveTool = (category: ToolbarCategoryId) =>
    groupItems(category).some(item =>
      typeof item === "number" ? isButtonActive(item) : isHiddenToolActive(item),
    );

  const renderCategoryTools = () => renderItems(groupItems(activeCategory));

  // ─── T+2: a divider between the groups ────────────────────────────────────
  const groupDivider = (key: string) => (
    <div
      key={key}
      aria-hidden
      className="shrink-0 self-stretch bg-[#e9e9e9]"
      style={{ width: 1, minHeight: 60 }}
    />
  );

  /** Buttons for a list of group items, primary or hidden, in the order given */
  const renderItems = (items: (number | string)[]) =>
    items
      .map(item => {
        if (typeof item === "number") {
          const tool = tools.find(t => t.id === item);
          return tool ? renderToolButton(tool) : null;
        }
        const tool = findHiddenTool(item);
        return tool ? renderHiddenMenuButton(tool) : null;
      })
      .filter((node): node is ReactNode => !!node);

  /**
   * The tool row, in the shared group order. Every option renders through this:
   * `includeHidden` decides whether the hidden tools sit inline or in a menu,
   * and only T+2 asks for the dividers.
   */
  const renderGroupedTools = ({ dividers, includeHidden }: { dividers: boolean; includeHidden: (id: string) => boolean }) =>
    TOOL_GROUPS.flatMap((group, groupIndex) => {
      const buttons = renderItems(
        group.items.filter(item => typeof item === "number" || includeHidden(item)),
      );
      if (!buttons.length) return [];
      if (!dividers) return buttons;
      const withDivider = groupIndex === 0 ? buttons : [groupDivider(`group-divider-${group.id}`), ...buttons];
      // the last group is followed by one more, separating the collapse button
      return groupIndex === TOOL_GROUPS.length - 1
        ? [...withDivider, groupDivider("group-divider-collapse")]
        : withDivider;
    });

  /**
   * T+7 ribbon tab strip. The chevron on the right shows/hides the tool row —
   * the ribbon pattern: tabs stay put, only the tools collapse. Picking a tab
   * while collapsed opens the row again, so a tab press is never a dead click.
   */
  const ribbonTabs = (
    <div className="flex items-stretch border-b border-[#e9e9e9]">
      <div className="flex flex-1 items-stretch gap-1 px-1 pt-1">
      {TOOLBAR_CATEGORIES.map(cat => {
        const isActive = activeCategory === cat.id;
        return (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`relative flex-1 h-[60px] px-4 rounded-t-[6px] text-[16px] leading-[20px] whitespace-nowrap transition-colors ${
              isActive ? "text-[#0087c8] font-medium" : "text-[#3e3d40] hover:bg-black/[0.04]"
            }`}
          >
            {cat.label}
            {isActive && <span className="absolute left-3 right-3 bottom-0 h-[3px] rounded-t-full bg-[#00adef]" />}
            {!isActive && categoryHasActiveTool(cat.id) && (
              <span className="absolute top-[8px] right-[8px] w-[6px] h-[6px] rounded-full bg-[#00adef]" />
            )}
          </button>
        );
      })}
      </div>
      <button
        onClick={toggleCollapsed}
        title={isCollapsed ? "Expand" : "Collapse"}
        className="w-[60px] h-[60px] shrink-0 flex items-center justify-center hover:bg-gray-50 transition-colors"
        style={{ borderLeft: "1px solid #e9e9e9" }}
      >
        <motion.div
          className="w-8 h-8 flex items-center justify-center"
          animate={{ rotate: isCollapsed ? 180 : 0 }}
          transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
        >
          <CollapseButton />
        </motion.div>
      </button>
    </div>
  );

  // ─── Split tool (Prep edit / Trim / Swap arches) — unused layout, kept for reference ─
  const isSplitToolActive = (id: SplitToolId) => {
    if (id === "prep-edit") return isPrepEditPanelOpen;
    if (id === "swap") return isButtonActive(3);
    return isHiddenToolActive(id);
  };

  // Tools in the group are mutually exclusive
  const toggleSplitTool = (id: SplitToolId) => {
    if (id === "prep-edit" || id === "swap") {
      setHiddenToolActive("trim", false);
      handleToolClick(id === "prep-edit" ? 2 : 3);
      return;
    }
    if (isPrepEditPanelOpen) handleToolClick(2);
    if (isButtonActive(3)) handleToolClick(3);
    toggleHiddenTool(id);
  };

  const selectSplitTool = (id: SplitToolId) => {
    setSplitToolId(id);
    if (!isSplitToolActive(id)) toggleSplitTool(id);
  };

  const renderSplitTool = () => {
    const current = SPLIT_TOOLS.find(t => t.id === splitToolId)!;
    const isActive = isSplitToolActive(current.id);
    return (
      <motion.div
        key="split-tool"
        className="flex flex-col items-center justify-center relative"
        layout initial={false}
        transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
      >
        <div className="flex items-center gap-[2px]">
          <button
            onClick={() => toggleSplitTool(current.id)}
            className={`w-[60px] h-[60px] rounded-[10px] flex items-center justify-center transition-all duration-200 ${
              isActive ? "bg-[#dff5fc] border border-[#00adef]" : "bg-white hover:bg-gray-50"
            } active:scale-95 active:shadow-inner`}
          >
            <div className="w-[48px] h-[48px] flex items-center justify-center">
              {current.icon}
            </div>
          </button>
          <ToolbarDarkMenu
            items={[
              ...SPLIT_TOOLS.filter(t => t.id !== splitToolId).map(t => ({
                id: t.id,
                label: t.label,
                icon: t.menuIcon,
                checked: false,
                onSelect: () => selectSplitTool(t.id),
              })),
              ...T7_MORE_TOOLS.map(t => ({
                id: t.id,
                label: t.label,
                icon: hiddenToolMenuIcon(t),
                checked: isHiddenToolActive(t.id),
                onSelect: () => toggleHiddenTool(t.id),
              })),
            ]}
            trigger={
              <button
                aria-label="More tools"
                className="w-[44px] h-[60px] rounded-[10px] flex items-center justify-center text-[#3e3d40] bg-transparent transition-colors hover:bg-black/5 data-[state=open]:bg-black/10 active:scale-95"
              >
                <ChevronDown className="size-6" strokeWidth={2.25} />
              </button>
            }
          />
        </div>
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.p
              key="label"
              className={`text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words ${isActive ? "text-[#408DC1]" : "text-black"}`}
              initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
            >
              {current.label}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  // ─── Renderer for the selected tool pinned inside the toolbar ─────────────
  const renderPinnedTool = (tool: HiddenTool) => (
    <motion.div
      key={`pinned-${tool.id}`}
      className="flex flex-col items-center justify-center relative"
      layout initial={false}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
    >
      <button
        onClick={() => setHiddenToolActive(tool.id, false)}
        className="w-[60px] h-[60px] rounded-[10px] flex items-center justify-center transition-all duration-200 bg-[#dff5fc] border border-[#00adef] active:scale-95 active:shadow-inner"
      >
        <div className="w-[48px] h-[48px] flex items-center justify-center">
          {hiddenToolIcon(tool)}
        </div>
      </button>
      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.p
            key="pinned-label"
            className="text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words text-[#408DC1]"
            initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
          >
            {tool.label}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );

  // ─── Flyout pill (shared by both options, just the trigger differs) ─────────
  const flyoutPill = (
    <AnimatePresence>
      {hiddenMenuOpen && (
        <motion.div
          className={`bg-white rounded-[8px] flex items-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] ${isCollapsed ? "p-2 gap-2" : "p-3 gap-4"}`}
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
        >
          {ORDERED_HIDDEN_TOOLS.map(t => renderHiddenMenuButton(t))}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const dotsVerticalIcon = (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="5"  r="2" fill="#3E3D40" />
      <circle cx="12" cy="12" r="2" fill="#3E3D40" />
      <circle cx="12" cy="19" r="2" fill="#3E3D40" />
    </svg>
  );
  // Label under the hidden-menu trigger, shown when the toolbar is expanded
  const moreToolsLabel = (
    <AnimatePresence mode="wait">
      {!isCollapsed && (
        <motion.p
          key="more-tools-label"
          className={`text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words ${hiddenMenuOpen ? "text-[#408DC1]" : "text-black"}`}
          initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
        >
          More tools
        </motion.p>
      )}
    </AnimatePresence>
  );

  // ─── Trigger button — divider variant, used by the flyout and dropdown options ─
  const triggerButtonDivider = (
    <button
      onClick={() => setHiddenMenuOpen(o => !o)}
      aria-label="More tools"
      className={`min-w-[60px] px-[6px] self-stretch flex flex-col items-center justify-center transition-all duration-150 ${
        hiddenMenuOpen ? "bg-[#dff5fc]" : "bg-white hover:bg-gray-50"
      } active:scale-95`}
      style={{ borderLeft: "1px solid #e9e9e9", borderRadius: 0 }}
    >
      <div className="w-[48px] h-[60px] flex items-center justify-center">
        {dotsVerticalIcon}
      </div>
      {moreToolsLabel}
    </button>
  );

  // ─── T+8: vertical rail down the right edge ───────────────────────────────
  // Labels sit beside the icon rather than under it: a column has room to widen,
  // so long or translated labels lengthen the rail instead of wrapping.
  const railRow = (
    key: string,
    label: string,
    icon: ReactNode,
    isActive: boolean,
    onClick: () => void,
    danger = false,
  ) => (
    <button
      key={key}
      onClick={onClick}
      title={label}
      className={`flex items-center gap-3 rounded-[10px] border transition-all duration-200 active:scale-[0.98] ${
        isActive ? "bg-[#dff5fc] border-[#00adef]" : "bg-transparent border-transparent hover:bg-gray-100"
      }`}
      style={{
        height: 60,
        width: isCollapsed ? 60 : 236,
        padding: isCollapsed ? 0 : "0 10px",
        justifyContent: isCollapsed ? "center" : "flex-start",
      }}
    >
      <span className="flex w-[48px] h-[48px] shrink-0 items-center justify-center">{icon}</span>
      {!isCollapsed && (
        <span
          className={`text-[16px] leading-[20px] tracking-[-0.1504px] text-left truncate ${
            danger ? "text-[#d43f58]" : isActive ? "text-[#408DC1]" : "text-black"
          }`}
        >
          {label}
        </span>
      )}
    </button>
  );

  const verticalRail = (
    <motion.div
      layout
      transition={{ layout: { duration: 0.25, ease: [0, 0, 1, 1] } }}
      className="bg-white rounded-[12px] p-2 flex flex-col gap-1 shadow-[0_6px_20px_rgba(0,0,0,0.15)] max-h-[calc(100vh-32px)] overflow-y-auto"
    >
      {railRow(
        "rail-collapse",
        "Collapse",
        <ChevronDown className={`size-6 text-[#3e3d40] transition-transform duration-200 ${isCollapsed ? "rotate-90" : "-rotate-90"}`} strokeWidth={2.25} />,
        false,
        toggleCollapsed,
      )}
      {/* The same three groups as T+2, read down the column instead of across */}
      {TOOL_GROUPS.map(group => (
        <Fragment key={`rail-group-${group.id}`}>
          <div className="h-px bg-[#e9e9e9] mx-1 my-1" />
          {group.items.map(item => {
            if (typeof item === "number") {
              const tool = tools.find(t => t.id === item);
              return tool
                ? railRow(`rail-${tool.id}`, tool.label, <tool.component />, isButtonActive(tool.id), () => handleToolClick(tool.id))
                : null;
            }
            const tool = findHiddenTool(item);
            return tool
              ? railRow(`rail-${tool.id}`, tool.label, hiddenToolIcon(tool), isHiddenToolActive(tool.id), () => handleHiddenToolClick(tool.id), tool.id === "delete-segment")
              : null;
          })}
        </Fragment>
      ))}
    </motion.div>
  );

  return (
    <div className="flex flex-col gap-2 items-end relative" data-toolbar>
      {/* Option badges — hidden with the rest of the overlay UI when H is pressed */}
      {showBadge && (
      <div className="self-end flex gap-1">
        <div className="text-[11px] font-semibold bg-black/50 text-white px-2 py-0.5 rounded-full select-none pointer-events-none tracking-wide">
          T+{menuOption}
        </div>
        {scanAssistOption != null && (
          <div className={`text-[11px] font-semibold px-2 py-0.5 rounded-full select-none pointer-events-none tracking-wide ${scanAssistOption === 3 ? 'bg-[#009ACE] text-white' : 'bg-black/30 text-white'}`}>
            A+{scanAssistOption}
          </div>
        )}
      </div>
      )}

      {/* Main toolbar */}
      {behavior === 10 ? verticalRail : (
      <div style={{ position: 'relative' }}>
      {/* Labeled icon grid below the toolbar (hidden option) */}
      {behavior === 5 && (
        <AnimatePresence>
          {hiddenMenuOpen && (
            <motion.div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                zIndex: 50,
                borderRadius: 16,
                boxShadow: '0px 8px 24px rgba(0,0,0,0.18)',
                background: 'white',
                padding: 8,
              }}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0, 0, 1, 1] }}
            >
              {/* Labeled icon grid — each cell: icon tile + label */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 88px)', gap: 8 }}>
                {ORDERED_HIDDEN_TOOLS.map(tool => {
                  const isActive = isHiddenToolActive(tool.id);
                  return (
                    <button
                      key={tool.id}
                      onClick={() => handleHiddenToolClick(tool.id)}
                      style={{
                        width: 88,
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                        gap: 4, padding: '8px 4px 8px',
                        borderRadius: 10,
                        border: isActive ? '1.5px solid #00adef' : '1.5px solid transparent',
                        background: isActive ? '#dff5fc' : 'white',
                        cursor: 'pointer',
                        transition: 'background 0.15s, border-color 0.15s',
                      }}
                      className="active:scale-95"
                    >
                      <div style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {hiddenToolIcon(tool)}
                      </div>
                      <span style={{
                        fontFamily: 'Roboto, sans-serif', fontSize: 14, fontWeight: 400,
                        color: isActive ? '#0087c8' : '#3e3d40',
                        textAlign: 'center', lineHeight: 1.2,
                        whiteSpace: 'normal', wordBreak: 'break-word',
                        width: '100%',
                      }}>
                        {tool.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
      <motion.div
        className={`bg-white rounded-[8px] w-fit max-w-[calc(100vw-32px)] shadow-[0_6px_20px_rgba(0,0,0,0.15)] overflow-hidden ${
          behavior === 6 ? "flex flex-col items-stretch" : `${isCollapsed ? "p-2" : "p-3"} flex gap-2 items-start`
        }`}
        layout
        transition={{ layout: { duration: 0.25, ease: [0, 0, 1, 1] } }}
        style={behavior === 6 ? { minWidth: ribbonMinWidth } : undefined}
      >
        {/* T+7 ribbon: category tabs above the tool row */}
        {behavior === 6 && ribbonTabs}
        <div
          ref={ribbonBodyRef}
          className={behavior === 6 ? `${isCollapsed ? "p-2" : "p-3"} flex w-full ${isCollapsed ? "gap-2" : "gap-4"} items-start` : "contents"}
        >
        <motion.div
          className={`flex ${isCollapsed ? "gap-2" : "gap-4"} items-start ${behavior === 6 ? "w-full [&>*]:flex-1" : ""} ${(behavior === 8 || behavior === 9 || behavior === 11) ? "flex-wrap justify-end" : ""}`}
          layout
          transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
        >
          {behavior === 6
            ? renderCategoryTools()
            : behavior === 7
            ? tools
                .filter(t => t.id !== 3)
                .map(t => (t.id === 2 ? renderSplitTool() : renderToolButton(t)))
            : renderGroupedTools({
                // only T+2 separates the groups with a line
                dividers: behavior === 11,
                // where the hidden tools live: inline in T+1/T+2, inline minus the
                // corner switches in T+3, on expand in T+9, and in a menu elsewhere
                includeHidden: id =>
                  behavior === 8 || behavior === 11
                    ? true
                    : behavior === 9
                    ? !CORNER_TOGGLES.some(t => t.id === id)
                    : behavior === 3
                    ? !isCollapsed
                    : false,
              })}
          <AnimatePresence>
            {(behavior === 1 || behavior === 2 || behavior === 5 || (behavior === 3 && isCollapsed) || behavior === 7) &&
              activeHiddenTools
                .filter(id => (behavior !== 7 || T7_MORE_TOOLS.some(t => t.id === id)) && !(behavior === 2 && CORNER_TOGGLES.some(t => t.id === id)))
                .map(id => findHiddenTool(id))
                .filter((t): t is HiddenTool => !!t)
                .map(tool => renderPinnedTool(tool))}
          </AnimatePresence>
          {/* Scan Assist button — Option 3, inside the tool row */}
          {showScanAssistButton && (
            <motion.div
              className="flex flex-col items-center justify-center relative"
              layout initial={false}
              transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
            >
              <button
                onClick={() => onScanAssistChange?.(!scanAssistEnabled)}
                className={`w-[60px] h-[60px] rounded-[10px] flex items-center justify-center transition-all duration-200 ${
                  scanAssistEnabled ? "bg-[#dff5fc] border border-[#00adef]" : "bg-white hover:bg-gray-50"
                } active:scale-95 active:shadow-inner`}
              >
                <div className="w-[48px] h-[48px] flex items-center justify-center">
                  <IconScanAssist />
                </div>
              </button>
              <AnimatePresence mode="wait">
                {!isCollapsed && (
                  <motion.p
                    key="sa-label"
                    className={`text-[16px] leading-[20px] tracking-[-0.1504px] mt-1 text-center max-w-[92px] break-words ${scanAssistEnabled ? "text-[#408DC1]" : "text-black"}`}
                    initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.2 }}
                  >
                    Scan Assist
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          )}
          {/* Split option: appliance scan + saliva detection are always in the toolbar */}
          {behavior === 7 && T7_DEFAULT_TOOLS.map(t => renderHiddenMenuButton(t))}

        </motion.div>

        {/* T+4–T+6: divider trigger + collapse without border; the rest: just collapse with border */}
        {(behavior === 1 || behavior === 2 || behavior === 4 || behavior === 5) ? (
          <div className="flex self-stretch">
            {triggerButtonDivider}
            <button
              onClick={toggleCollapsed}
              className="w-[60px] self-stretch flex items-center justify-center transition-all duration-150 bg-white hover:bg-gray-50 active:scale-95 active:shadow-inner"
              style={{ borderRadius: 0 }}
            >
              <motion.div
                className="w-8 h-8 flex items-center justify-center"
                animate={{ rotate: isCollapsed ? 180 : 0 }}
                transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
              >
                <CollapseButton />
              </motion.div>
            </button>
          </div>
        ) : behavior === 6 ? null : (
          /* T+1, T+2, T+3, T+9: no trigger, collapse with left divider */
          <button
            onClick={toggleCollapsed}
            className="w-[60px] self-stretch flex items-center justify-center transition-all duration-150 bg-white hover:bg-gray-50 active:scale-95 active:shadow-inner"
            style={{ borderLeft: behavior === 11 ? undefined : "1px solid #e9e9e9", borderRadius: 0 }}
          >
            <motion.div
              className="w-8 h-8 flex items-center justify-center"
              animate={{ rotate: isCollapsed ? 180 : 0 }}
              transition={{ duration: 0.25, ease: [0, 0, 1, 1] }}
            >
              <CollapseButton />
            </motion.div>
          </button>
        )}
        </div>{/* end T+6 ribbon body wrapper */}
      </motion.div>
      </div>
      )}{/* end main toolbar relative wrapper */}

      {/* T+4 flyout pill — stays open after a selection */}
      {(behavior === 1 || behavior === 4) && flyoutPill}

      {/* T+6 vertical dropdown */}
      {behavior === 2 && (
        <AnimatePresence>
          {hiddenMenuOpen && (
            <motion.div
              className="bg-white flex flex-col w-[287px]"
              style={{
                borderRadius: 8,
                border: "1px solid rgba(0,0,0,0.09)",
                boxShadow: "0px 1px 1px rgba(0,0,0,0.25)",
                padding: 4,
              }}
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0, 0, 1, 1] }}
            >
              {VERTICAL_MENU_TOGGLES.map(item => {
                const config = CORNER_TOGGLES.find(t => t.id === item.id) ?? { onWhenActive: true };
                const toolOn = isHiddenToolActive(item.id);
                const checked = config.onWhenActive ? toolOn : !toolOn;
                return (
                  <label
                    key={item.id}
                    className="flex items-center gap-4 w-full cursor-pointer rounded-[8px] hover:bg-gray-50 transition-colors duration-150"
                    style={{ height: 60, padding: 12 }}
                  >
                    <span className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32 }}>
                      <img src={item.icon} alt={item.label} style={{ width: 32, height: 32, objectFit: "contain", display: "block" }} />
                    </span>
                    <span
                      className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
                      style={{ fontFamily: "Roboto, sans-serif", fontWeight: 400, fontSize: 16, lineHeight: "24px", color: "#121212" }}
                    >
                      {item.label}
                    </span>
                    <Switch
                      checked={checked}
                      onCheckedChange={next => setHiddenToolActive(item.id, config.onWhenActive ? next : !next)}
                    />
                  </label>
                );
              })}
              <div style={{ height: 1, background: "rgba(0,0,0,0.09)", margin: "4px 12px" }} />
              {undoInMenu && (
                <button
                  onClick={() => { handleToolClick(5); setHiddenMenuOpen(false); }}
                  className="flex items-center gap-4 w-full text-left rounded-[8px] hover:bg-gray-50 transition-colors duration-150"
                  style={{ height: 60, padding: 12 }}
                >
                  <span className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32 }}>
                    <img src={imgVMenuUndo} alt="Undo" style={{ width: 32, height: 32, objectFit: "contain", display: "block" }} />
                  </span>
                  <span style={{ fontFamily: "Roboto, sans-serif", fontWeight: 400, fontSize: 16, lineHeight: "24px", color: "#121212" }}>
                    Undo scan
                  </span>
                </button>
              )}
              <button
                onClick={() => { toggleHiddenTool("delete-segment"); setHiddenMenuOpen(false); }}
                className="flex items-center gap-4 w-full text-left rounded-[8px] hover:bg-red-50/50 transition-colors duration-150"
                style={{ height: 60, padding: 12 }}
              >
                <span className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32 }}>
                  <img src={imgVMenuDelete} alt="Delete segment" style={{ width: 32, height: 32, objectFit: "contain", display: "block" }} />
                </span>
                <span style={{ fontFamily: "Roboto, sans-serif", fontWeight: 400, fontSize: 16, lineHeight: "24px", color: "#d43f58" }}>
                  Delete segment
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* T+3: scan settings as switches in the bottom-right corner of the screen */}
      {behavior === 9 && <CornerToggles isActive={isHiddenToolActive} setActive={setHiddenToolActive} />}

      {/* T+0: today's behaviour — the tools open where the user presses the scan */}
      {behavior === 0 && <PressHiddenMenu onPick={toggleHiddenTool} />}

      {/* Confirmation before a destructive tool turns on */}
      <ConfirmToolDialog
        message={pendingTool ? CONFIRM_TOOLS[pendingTool] : null}
        onConfirm={() => { if (pendingTool) setHiddenToolActive(pendingTool, true); setPendingTool(null); }}
        onCancel={() => setPendingTool(null)}
      />

      {/* Toast */}
      <div className="self-end">
        <UndoToast message={toast.message} visible={toast.visible} />
      </div>
    </div>
  );
}
