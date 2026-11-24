import iconScanColor from "../../assets/facelift/icon-scan-color.svg";
import iconScanColor2 from "../../assets/facelift/icon-scan-color2.svg";
import iconIocNiri from "../../assets/facelift/icon-ioc-niri.svg";
import iconMarginLine from "../../assets/facelift/icon-margin-line.svg";
import iconMarginLine2 from "../../assets/facelift/icon-margin-line2.svg";
import iconPrepQc from "../../assets/facelift/icon-prep-qc.svg";
import iconPrepQc2 from "../../assets/facelift/icon-prep-qc2.svg";
import iconTrimArea from "../../assets/facelift/icon-trim-area.svg";
import iconViewPanelOutline from "../../assets/facelift/icon-view-panel-outline.svg";
import iconViewPanelChevron from "../../assets/facelift/icon-view-panel-chevron.svg";

// Tool IDs match ToolbarView.tsx:
// 0 = Monochrome (color toggle), 1 = IOC-Niri, 2 = Occlusgram, 3 = Margin Line, 4 = Prep QC, 5 = Trim

interface ToolbarViewFaceliftProps {
  activeTool: number | null;
  isMonochromeActive?: boolean;
  onToolClick: (toolId: number) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isDentures?: boolean;
}

function ToolButton({
  isActive,
  onClick,
  title,
  children,
}: {
  isActive: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="flex items-center justify-center w-[52px] h-[52px] rounded-[8px] transition-colors shrink-0"
      style={{ background: isActive ? "#8adaff" : "transparent" }}
    >
      {children}
    </button>
  );
}

export default function ToolbarViewFacelift({
  activeTool,
  isMonochromeActive = false,
  onToolClick,
  isCollapsed,
  onToggleCollapse,
  isDentures = false,
}: ToolbarViewFaceliftProps) {
  return (
    <div
      className="bg-white rounded-[8px] shadow-[0_6px_20px_rgba(0,0,0,0.15)] flex flex-col items-center gap-[4px] p-[8px]"
      style={{ minWidth: 68 }}
    >
      {!isCollapsed && (
        <>
          {/* Color (monochrome toggle) */}
          <ToolButton isActive={isMonochromeActive} onClick={() => onToolClick(0)} title="Color">
            <div className="relative w-[44px] h-[44px]">
              <img src={iconScanColor} alt="Color" className="absolute inset-0 w-full h-full object-contain" />
              {isMonochromeActive && (
                <img src={iconScanColor2} alt="" className="absolute inset-0 w-full h-full object-contain" />
              )}
            </div>
          </ToolButton>

          {/* IOC-Niri */}
          <ToolButton isActive={activeTool === 1} onClick={() => onToolClick(1)} title="IOC Niri">
            <img src={iconIocNiri} alt="IOC Niri" className="w-[44px] h-[44px] object-contain" />
          </ToolButton>

          {/* Occlusgram — reuse color icon as placeholder, visually distinct with label */}
          <ToolButton isActive={activeTool === 2} onClick={() => onToolClick(2)} title="Occlusgram">
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
              <ellipse cx="22" cy="22" rx="14" ry="10" stroke={activeTool === 2 ? "#009ACE" : "#8a8a8a"} strokeWidth="2" />
              <ellipse cx="22" cy="22" rx="8" ry="5" stroke={activeTool === 2 ? "#009ACE" : "#8a8a8a"} strokeWidth="1.5" />
              <line x1="22" y1="12" x2="22" y2="32" stroke={activeTool === 2 ? "#009ACE" : "#c0c0c0"} strokeWidth="1.5" />
              <line x1="8" y1="22" x2="36" y2="22" stroke={activeTool === 2 ? "#009ACE" : "#c0c0c0"} strokeWidth="1.5" />
            </svg>
          </ToolButton>

          {!isDentures && (
            <>
              {/* Margin Line */}
              <ToolButton isActive={activeTool === 3} onClick={() => onToolClick(3)} title="Margin Line">
                <div className="relative w-[44px] h-[44px]">
                  <img src={iconMarginLine} alt="Margin Line" className="absolute inset-0 w-full h-full object-contain" />
                  {activeTool === 3 && (
                    <img src={iconMarginLine2} alt="" className="absolute inset-0 w-full h-full object-contain" />
                  )}
                </div>
              </ToolButton>

              {/* Prep QC */}
              <ToolButton isActive={activeTool === 4} onClick={() => onToolClick(4)} title="Prep QC">
                <div className="relative w-[44px] h-[44px]">
                  <img src={iconPrepQc} alt="Prep QC" className="absolute inset-0 w-full h-full object-contain" />
                  {activeTool === 4 && (
                    <img src={iconPrepQc2} alt="" className="absolute inset-0 w-full h-full object-contain" />
                  )}
                </div>
              </ToolButton>
            </>
          )}

          {/* Trim */}
          <ToolButton isActive={activeTool === 5} onClick={() => onToolClick(5)} title="Trim">
            <img src={iconTrimArea} alt="Trim" className="w-[44px] h-[44px] object-contain" />
          </ToolButton>

          <div className="w-full h-px bg-[#e8e8e8] my-[2px]" />
        </>
      )}

      {/* Collapse toggle */}
      <button
        onClick={onToggleCollapse}
        title={isCollapsed ? "Expand toolbar" : "Collapse toolbar"}
        className="flex items-center justify-center w-[52px] h-[36px] rounded-[8px] hover:bg-gray-50 transition-colors"
      >
        <div className="relative w-[44px] h-[24px]">
          <img src={iconViewPanelOutline} alt="" className="absolute inset-0 w-full h-full object-contain" />
          <img
            src={iconViewPanelChevron}
            alt="Toggle"
            className="absolute inset-0 w-full h-full object-contain transition-transform"
            style={{ transform: isCollapsed ? "rotate(180deg)" : "none" }}
          />
        </div>
      </button>
    </div>
  );
}
