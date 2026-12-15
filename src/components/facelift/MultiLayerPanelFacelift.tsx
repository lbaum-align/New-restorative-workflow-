import { useEffect, useState } from "react";
import jawUpperUpper from "../../assets/facelift/view/jaw-upper-upper.svg";
import jawUpperLower from "../../assets/facelift/view/jaw-upper-lower.svg";
import jawLowerUpper from "../../assets/facelift/view/jaw-lower-upper.svg";
import jawLowerLower from "../../assets/facelift/view/jaw-lower-lower.svg";
import jawBiteUpper from "../../assets/facelift/view/jaw-bite-upper.svg";
import jawBiteLower from "../../assets/facelift/view/jaw-bite-lower.svg";
import iconChevronUp32 from "../../assets/facelift/view/chevron-up-32.svg";
import iconArch24 from "../../assets/facelift/view/arch-upper-24.svg";
import iconViewOn from "../../assets/facelift/view/view-on.svg";
import sliderThumb from "../../assets/facelift/view/slider-thumb.svg";
import BitesIconsNew from "../../imports/BitesIconsNew-3042-1228";
import { fl } from "./faceliftStyles";

// Figma "Master component" menu (node 344:26487 › 8182:266835 › 8303:290044)

interface ScannedLayer {
  id: string;
  label: string;
  type: "treatment" | "bite" | "pre-treatment" | "additional";
  scannedJaws: { upper: boolean; lower: boolean; bite: boolean };
}

interface LayerState {
  upper: number;
  lower: number;
  upperVisible: boolean;
  lowerVisible: boolean;
}

type LayerStates = {
  pretreatment?: LayerState;
  treatment?: LayerState;
  additional?: LayerState;
};

interface MultiLayerPanelFaceliftProps {
  /** When set, drives the expanded/collapsed state (true = collapsed). */
  collapsed?: boolean;
  selectedView: number; // 0=upper, 1=lower, 2=bite/both
  onViewChange: (view: number) => void;
  scannedLayers?: ScannedLayer[];
  layerStates?: LayerStates;
  onLayerStatesChange?: (states: LayerStates) => void;
  selectedBiteOptions?: string[];
  onBiteClick?: (bite: string) => void;
}

const ACTIVE_BG = "#8adaff";
const INTERACTIVE = "#009ace";

type BiteIconName = "Centric Occlusion" | "Left lateral" | "Right lateral" | "Protrusive" | "Retrusive";
const biteToIconName = (bite: string): BiteIconName => {
  const map: Record<string, BiteIconName> = {
    Centric: "Centric Occlusion",
    "Additional centric": "Centric Occlusion",
    "Left lateral": "Left lateral",
    "Right lateral": "Right lateral",
    Protrusive: "Protrusive",
    Retrusive: "Retrusive",
  };
  return map[bite] || "Centric Occlusion";
};

/* ── Jaw icons (48×48), geometry from Figma "Icons/Jaw Upper|Lower|Bite" ── */

function JawUpperIcon() {
  return (
    <div className="relative shrink-0 size-[48px]">
      <div className="-translate-x-1/2 -translate-y-1/2 absolute h-[32px] left-1/2 top-[calc(50%-1px)] w-[46px]">
        <div className="absolute h-[40px] left-[2px] top-[-1px] w-[48px]">
          <div className="-translate-x-1/2 -translate-y-1/2 absolute h-[19px] left-[calc(50%-3.46px)] overflow-clip top-[calc(50%+5.5px)] w-[45px]">
            <div className="absolute h-[15.934px] left-[1.65px] top-[-0.25px] w-[40.329px]">
              <div className="absolute inset-[-6.09%_-1.66%_-3.04%_-1.2%]">
                <img alt="" className="block max-w-none size-full" src={jawUpperLower} />
              </div>
            </div>
          </div>
          <div className="absolute h-[21px] left-[-2.04px] top-px w-[45px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={jawUpperUpper} />
          </div>
        </div>
      </div>
    </div>
  );
}

function JawStackIcon({ upper, lower, upperTop }: { upper: string; lower: string; upperTop: number }) {
  return (
    <div className="h-[38px] relative w-[46px]">
      <div className="absolute h-[40px] left-[2px] top-[-1px] w-[48px]">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute h-[32px] left-[calc(50%-3.5px)] overflow-clip top-[calc(50%-1px)] w-[45px]">
          <div className="absolute h-[15.934px] left-[1.69px] top-[12.75px] w-[40.329px]">
            <div className="absolute inset-[-5.64%_-1.48%_-3.14%_-1.24%]">
              <img alt="" className="block max-w-none size-full" src={lower} />
            </div>
          </div>
        </div>
        <div className="absolute h-[21px] left-[-2.04px] w-[45px]" style={{ top: upperTop }}>
          <img alt="" className="absolute block inset-0 max-w-none size-full" src={upper} />
        </div>
      </div>
    </div>
  );
}

function JawLowerIcon() {
  return (
    <div className="rotate-180">
      <div className="relative size-[48px]">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute flex h-[38px] items-center justify-center left-1/2 top-[calc(50%-2px)] w-[46px]">
          <div className="flex-none rotate-180">
            <JawStackIcon upper={jawLowerUpper} lower={jawLowerLower} upperTop={1} />
          </div>
        </div>
      </div>
    </div>
  );
}

function JawBiteIcon() {
  return (
    <div className="relative shrink-0 size-[48px]">
      <div className="-translate-x-1/2 -translate-y-1/2 absolute left-1/2 top-[calc(50%+1px)]">
        <JawStackIcon upper={jawBiteUpper} lower={jawBiteLower} upperTop={3} />
      </div>
    </div>
  );
}

export const JAW_VIEWS = [
  { label: "Upper jaw", Icon: JawUpperIcon },
  { label: "Lower jaw", Icon: JawLowerIcon },
  { label: "Bite", Icon: JawBiteIcon },
];

/* ── Building blocks ── */

function Divider() {
  return (
    <div className="h-[8px] relative shrink-0 w-full">
      <div className="absolute h-px left-0 right-0 top-[3px]" style={{ background: fl.borderSubtle }} />
    </div>
  );
}

function ItemTitle({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="w-full overflow-hidden text-ellipsis whitespace-nowrap"
      style={{ fontFamily: fl.font, fontSize: 18, lineHeight: "28px", color: fl.textPrimary }}
    >
      {children}
    </p>
  );
}

function SquareButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className="flex items-center justify-center size-[60px] rounded-[8px] shrink-0 overflow-clip hover:bg-[#f4f4f4] cursor-pointer"
      style={active ? { background: ACTIVE_BG } : undefined}
    >
      {children}
    </button>
  );
}

/** Figma "Slider" (8182:265884): 60px row — 4px blue line | 32px thumb | 4px grey line. Native range on top for input. */
function OpacitySlider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative flex flex-1 min-w-px h-[60px] items-center">
      <div
        className="h-[4px] min-w-0 rounded-l-[4px] border-2 border-solid"
        style={{ flex: `${pct} 1 0`, borderColor: INTERACTIVE }}
      />
      <img src={sliderThumb} alt="" width={32} height={32} className="relative shrink-0 size-[32px] pointer-events-none" />
      <div
        className="h-[4px] min-w-0 rounded-r-[4px] border-2 border-solid"
        style={{ flex: `${100 - pct} 1 0`, borderColor: fl.borderSubtle }}
      />
      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer m-0"
      />
    </div>
  );
}

function SliderRow({
  jaw,
  value,
  visible,
  layerLabel,
  onValueChange,
  onToggleVisible,
}: {
  jaw: "upper" | "lower";
  value: number;
  visible: boolean;
  layerLabel: string;
  onValueChange: (v: number) => void;
  onToggleVisible: () => void;
}) {
  return (
    <div className="flex gap-[24px] items-center w-full">
      <div className="flex flex-1 gap-[16px] items-center min-w-px" style={{ opacity: visible ? 1 : 0.4 }}>
        <img
          src={iconArch24}
          alt={jaw === "upper" ? "Upper" : "Lower"}
          width={24}
          height={24}
          className="shrink-0"
          style={jaw === "lower" ? { transform: "rotate(180deg)" } : undefined}
        />
        <OpacitySlider value={value} onChange={onValueChange} label={`${layerLabel} ${jaw} opacity`} />
      </div>
      <button
        type="button"
        onClick={onToggleVisible}
        aria-pressed={visible}
        title={visible ? "Hide" : "Show"}
        className="shrink-0 size-[24px] cursor-pointer"
        style={{ opacity: visible ? 1 : 0.35 }}
      >
        <img src={iconViewOn} alt="" width={24} height={24} />
      </button>
    </div>
  );
}

/* ── Panel ── */

export default function MultiLayerPanelFacelift({
  selectedView,
  onViewChange,
  scannedLayers = [],
  layerStates = {},
  onLayerStatesChange,
  selectedBiteOptions = [],
  onBiteClick,
  collapsed,
}: MultiLayerPanelFaceliftProps) {
  const [isExpanded, setIsExpanded] = useState(!collapsed);
  // Parent can force the panel shut (e.g. while the margin line tool is open) and reopen it afterwards
  useEffect(() => {
    if (collapsed !== undefined) setIsExpanded(!collapsed);
  }, [collapsed]);
  const [activeBite, setActiveBite] = useState<string | null>(null);

  const defaultLayerState: LayerState = { upper: 50, lower: 50, upperVisible: true, lowerVisible: true };

  // Figma order: Pre-Treatment, Treatment scan, Additional scan
  const layers: { key: keyof LayerStates; layer: ScannedLayer }[] = [];
  const pt = scannedLayers.find((l) => l.type === "pre-treatment");
  const tx = scannedLayers.find((l) => l.type === "treatment");
  const add = scannedLayers.find((l) => l.type === "additional");
  if (pt) layers.push({ key: "pretreatment", layer: pt });
  if (tx) layers.push({ key: "treatment", layer: tx });
  if (add) layers.push({ key: "additional", layer: add });

  // Upper view → upper sliders, lower view → lower sliders, bite → both
  const viewJaws: ("upper" | "lower")[] = selectedView === 0 ? ["upper"] : selectedView === 1 ? ["lower"] : ["upper", "lower"];

  const update = (key: keyof LayerStates, patch: Partial<LayerState>) => {
    const s = layerStates[key] ?? defaultLayerState;
    onLayerStatesChange?.({ ...layerStates, [key]: { ...s, ...patch } });
  };

  const visibleLayers = layers
    .map(({ key, layer }) => ({ key, layer, jaws: viewJaws.filter((j) => layer.scannedJaws[j]) }))
    .filter((l) => l.jaws.length > 0);

  return (
    <div
      className="bg-white rounded-[8px] flex flex-col items-start py-[4px]"
      style={{ width: 331, filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.13))" }}
      data-name="Menu"
    >
      {/* Item 01 — Jaw selector */}
      <div className="flex flex-col w-full">
        <div className="flex gap-[4px] items-center p-[8px] w-full">
          <div className="flex gap-[12px] items-center w-[251px]">
            {JAW_VIEWS.map(({ label, Icon }, i) => (
              <SquareButton key={label} active={selectedView === i} onClick={() => onViewChange(i)} title={label}>
                <Icon />
              </SquareButton>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded((e) => !e)}
            aria-expanded={isExpanded}
            title={isExpanded ? "Collapse" : "Expand"}
            className="flex items-center justify-center size-[60px] p-[12px] border-l cursor-pointer shrink-0"
            style={{ borderColor: fl.borderSubtle }}
          >
            <img
              src={iconChevronUp32}
              alt=""
              width={32}
              height={32}
              style={{ transform: isExpanded ? "none" : "rotate(180deg)" }}
            />
          </button>
        </div>
        {isExpanded && (selectedBiteOptions.length > 0 || visibleLayers.length > 0) && <Divider />}
      </div>

      {isExpanded && (
        <>
          {/* Item 02 — Bites */}
          {selectedBiteOptions.length > 0 && (
            <div className="flex flex-col px-[4px] w-full">
              <div className="flex flex-col gap-[20px] px-[12px] py-[8px] w-full">
                <ItemTitle>Bites</ItemTitle>
                <div className="flex flex-wrap gap-x-[12px] gap-y-[4px]">
                  {selectedBiteOptions.map((bite) => (
                    <SquareButton
                      key={bite}
                      title={bite}
                      active={selectedView === 2 && activeBite === bite}
                      onClick={() => {
                        setActiveBite(bite);
                        onBiteClick?.(bite);
                      }}
                    >
                      <BitesIconsNew className="overflow-clip relative shrink-0 size-[48px]" bite={biteToIconName(bite)} size="48" />
                    </SquareButton>
                  ))}
                </div>
              </div>
              {visibleLayers.length > 0 && <Divider />}
            </div>
          )}

          {/* Items 03+ — layers with per-jaw opacity sliders */}
          {visibleLayers.map(({ key, layer, jaws }, idx) => {
            const s = layerStates[key] ?? defaultLayerState;
            return (
              <div key={key} className="flex flex-col px-[4px] w-full">
                <div className="flex flex-col gap-[20px] p-[16px] w-full">
                  <ItemTitle>{layer.label}</ItemTitle>
                  <div className="flex flex-col gap-[8px] w-full">
                    {jaws.map((jaw) => (
                      <SliderRow
                        key={jaw}
                        jaw={jaw}
                        layerLabel={layer.label}
                        value={jaw === "upper" ? s.upper : s.lower}
                        visible={jaw === "upper" ? s.upperVisible : s.lowerVisible}
                        onValueChange={(v) => update(key, jaw === "upper" ? { upper: v } : { lower: v })}
                        onToggleVisible={() =>
                          update(key, jaw === "upper" ? { upperVisible: !s.upperVisible } : { lowerVisible: !s.lowerVisible })
                        }
                      />
                    ))}
                  </div>
                </div>
                {idx < visibleLayers.length - 1 && <Divider />}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
