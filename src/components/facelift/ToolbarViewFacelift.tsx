import iconMonochrome from "../../assets/facelift/view/monochrome.svg";
import iconIocNiri from "../../assets/facelift/view/ioc-niri.svg";
import iconOcc from "../../assets/facelift/view/occ.svg";
import iconMarginLine from "../../assets/facelift/view/margin-line.svg";
import iconTrimArea from "../../assets/facelift/view/trim-area.svg";
import iconChevronDown32 from "../../assets/facelift/view/chevron-down-32.svg";
import prepQcIntersect from "../../assets/facelift/view/prepqc-intersect.svg";
import prepQcMask from "../../assets/facelift/view/prepqc-mask.svg";
import prepQcVector from "../../assets/facelift/view/prepqc-vector.svg";
import prepQcArrow from "../../assets/facelift/view/prepqc-arrow.svg";
import { fl } from "./faceliftStyles";

// Tool IDs match ToolbarView.tsx:
// 0 = Monochrome (color toggle), 1 = IOC-Niri (Review Tool), 2 = Occlusgram, 3 = Margin Line, 4 = Prep QC, 5 = Trim

interface ToolbarViewFaceliftProps {
  activeTool: number | null;
  isMonochromeActive?: boolean;
  onToolClick: (toolId: number) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isDentures?: boolean;
}

/** Figma "Icons/Prep Qc" (48×48) — composed from its exported parts */
function PrepQcIcon() {
  return (
    <div className="relative size-[48px]">
      <div className="absolute h-[30.537px] left-[3.26px] top-[8.21px] w-[41.473px]">
        <img alt="" className="absolute block inset-0 max-w-none size-full" src={prepQcIntersect} />
      </div>
      <div className="absolute left-[2px] size-[44px] top-[2px]">
        <img alt="" className="absolute block inset-0 max-w-none size-full" src={prepQcMask} />
      </div>
      <div className="-translate-x-1/2 absolute bottom-[22.92%] left-1/2 top-[47.87%] w-[18px]">
        <div className="absolute inset-[-5.36%_-4.53%_-5.35%_-4.48%]">
          <img alt="" className="block max-w-none size-full" src={prepQcVector} />
        </div>
      </div>
      <div className="absolute flex h-[17.398px] items-center justify-center left-[26.29px] top-[8.4px] w-[17.142px]">
        <div className="flex-none rotate-[-46.35deg]">
          <div className="h-[8.382px] relative w-[16.049px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={prepQcArrow} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolButton({
  label,
  isActive,
  onClick,
  showLabel,
  children,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  showLabel: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-pressed={isActive}
      className={`group flex flex-col items-center gap-[4px] rounded-[6px] shrink-0 cursor-pointer ${showLabel ? "py-[4px]" : ""}`}
    >
      <div
        className="flex items-center justify-center size-[60px] rounded-[8px] transition-colors group-hover:bg-[#f4f4f4]"
        style={isActive ? { background: "#8adaff" } : undefined}
      >
        {children}
      </div>
      {showLabel && (
      <div className="flex items-center justify-center px-[4px] w-[110px]">
        <span
          className="whitespace-nowrap"
          style={{ fontFamily: fl.font, fontSize: 16, lineHeight: "24px", color: isActive ? fl.focus : fl.textPrimary }}
        >
          {label}
        </span>
      </div>
      )}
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
      className={`bg-white rounded-[8px] p-[8px] flex items-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] ${isCollapsed ? "gap-[8px]" : "gap-[4px]"}`}
      data-name="Toolbar"
    >
      {/* Collapsed: icon-only row (Figma 5619:83500). Expanded: icons with labels. */}
      <>
          {/* "Scan color" is active while the model is shown in color (monochrome off) */}
          <ToolButton label="Scan color" isActive={!isMonochromeActive} showLabel={!isCollapsed} onClick={() => onToolClick(0)}>
            <img src={iconMonochrome} alt="" width={48} height={48} />
          </ToolButton>
          <ToolButton label="Review Tool" isActive={activeTool === 1} showLabel={!isCollapsed} onClick={() => onToolClick(1)}>
            <img src={iconIocNiri} alt="" width={48} height={48} />
          </ToolButton>
          <ToolButton label="Occlusgram" isActive={activeTool === 2} showLabel={!isCollapsed} onClick={() => onToolClick(2)}>
            <img src={iconOcc} alt="" width={48} height={48} />
          </ToolButton>
          {!isDentures && (
            <>
              <ToolButton label="Prep qc" isActive={activeTool === 4} showLabel={!isCollapsed} onClick={() => onToolClick(4)}>
                <PrepQcIcon />
              </ToolButton>
              <ToolButton label="Margin Line" isActive={activeTool === 3} showLabel={!isCollapsed} onClick={() => onToolClick(3)}>
                <img src={iconMarginLine} alt="" width={48} height={48} />
              </ToolButton>
            </>
          )}
          <ToolButton label="Trim" isActive={activeTool === 5} showLabel={!isCollapsed} onClick={() => onToolClick(5)}>
            <div className="relative size-[48px]">
              <div className="absolute inset-[16.51%_16.67%_14.58%_14.42%]">
                <div className="absolute inset-[-2.27%]">
                  <img alt="" className="block max-w-none size-full" src={iconTrimArea} />
                </div>
              </div>
            </div>
          </ToolButton>
      </>

      {/* Collapse / Expand */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className={`flex flex-col items-center justify-between self-stretch cursor-pointer border-l ${isCollapsed ? "w-[60px]" : "py-[4px] w-[110px]"}`}
        style={{ borderColor: fl.borderSubtle }}
        aria-expanded={!isCollapsed}
        title={isCollapsed ? "Expand" : "Collapse"}
      >
        <div className="flex items-center justify-center size-[60px]">
          <img
            src={iconChevronDown32}
            alt=""
            width={32}
            height={32}
            className="transition-transform"
            style={{ transform: isCollapsed ? "none" : "rotate(180deg)" }}
          />
        </div>
        {!isCollapsed && (
          <span style={{ fontFamily: fl.font, fontSize: 16, lineHeight: "24px", color: fl.textPrimary }}>Collapse</span>
        )}
      </button>
    </div>
  );
}
