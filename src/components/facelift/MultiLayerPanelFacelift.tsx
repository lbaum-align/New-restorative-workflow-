import { useState } from "react";
import iconJawUpper from "../../assets/facelift/icon-jaw-upper.svg";
import iconJawUpper2 from "../../assets/facelift/icon-jaw-upper2.svg";
import iconJawLower from "../../assets/facelift/icon-jaw-lower.svg";
import iconJawLower2 from "../../assets/facelift/icon-jaw-lower2.svg";
import iconJawBiteUpper from "../../assets/facelift/icon-jaw-bite-upper.svg";
import iconJawBiteLower from "../../assets/facelift/icon-jaw-bite-lower.svg";
import iconEye from "../../assets/facelift/icon-eye.svg";
import iconSlider from "../../assets/facelift/icon-slider.svg";
import iconChevronDown from "../../assets/facelift/icon-chevron-down.svg";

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

interface MultiLayerPanelFaceliftProps {
  selectedView: number; // 0=upper, 1=lower, 2=both
  onViewChange: (view: number) => void;
  scannedLayers?: ScannedLayer[];
  layerStates?: {
    pretreatment?: LayerState;
    treatment?: LayerState;
    additional?: LayerState;
  };
  onLayerStatesChange?: (states: {
    pretreatment?: LayerState;
    treatment?: LayerState;
    additional?: LayerState;
  }) => void;
}

function LayerRow({
  label,
  state,
  highlight,
  onChange,
}: {
  label: string;
  state: LayerState;
  highlight?: boolean;
  onChange: (state: LayerState) => void;
}) {
  const opacity = (state.upperVisible && state.lowerVisible)
    ? (state.upper + state.lower) / 2
    : state.upperVisible ? state.upper : state.lower;

  return (
    <div
      className="rounded-[8px] px-[12px] py-[10px] flex flex-col gap-[8px]"
      style={{ background: highlight ? "#e6f7ff" : "#f8f8f8" }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-[13px] font-medium truncate"
          style={{ fontFamily: "'Roboto', sans-serif", color: "#3e3d40" }}
        >
          {label}
        </span>
        <button
          onClick={() =>
            onChange({
              ...state,
              upperVisible: !state.upperVisible,
              lowerVisible: !state.lowerVisible,
            })
          }
          className="flex items-center justify-center w-[28px] h-[28px] rounded-[6px] hover:bg-black/8 transition-colors"
        >
          <img
            src={iconEye}
            alt="Toggle visibility"
            className="w-[18px] h-[18px] object-contain"
            style={{ opacity: state.upperVisible || state.lowerVisible ? 1 : 0.35 }}
          />
        </button>
      </div>
      <div className="flex items-center gap-[8px]">
        <img src={iconSlider} alt="" className="w-[16px] h-[16px] object-contain opacity-40 shrink-0" />
        <input
          type="range"
          min="0"
          max="100"
          value={opacity}
          onChange={(e) => {
            const v = Number(e.target.value);
            onChange({ ...state, upper: v, lower: v });
          }}
          className="flex-1 h-[4px] rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #009ACE 0%, #009ACE ${opacity}%, #d0d0d0 ${opacity}%, #d0d0d0 100%)`,
          }}
        />
      </div>
    </div>
  );
}

export default function MultiLayerPanelFacelift({
  selectedView,
  onViewChange,
  scannedLayers = [],
  layerStates = {},
  onLayerStatesChange,
}: MultiLayerPanelFaceliftProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const pretreatmentLayer = scannedLayers.find((l) => l.type === "pre-treatment");
  const treatmentLayer = scannedLayers.find((l) => l.type === "treatment");
  const additionalLayer = scannedLayers.find((l) => l.type === "additional");

  const defaultLayerState: LayerState = { upper: 50, lower: 50, upperVisible: true, lowerVisible: true };

  const ptState = layerStates.pretreatment ?? defaultLayerState;
  const txState = layerStates.treatment ?? defaultLayerState;
  const addState = layerStates.additional ?? defaultLayerState;

  const JAW_VIEWS = [
    { label: "Upper", activeIcon: iconJawUpper2, inactiveIcon: iconJawUpper },
    { label: "Lower", activeIcon: iconJawLower2, inactiveIcon: iconJawLower },
    { label: "Bite", activeIcon: iconJawBiteUpper, inactiveIcon: iconJawBiteLower },
  ];

  return (
    <div
      className="bg-white rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.12)] flex flex-col overflow-hidden"
      style={{ width: 296 }}
    >
      {/* Jaw selector row */}
      <div className="flex items-center gap-[4px] p-[8px] border-b border-[#f0f0f0]">
        {JAW_VIEWS.map((view, i) => {
          const isActive = selectedView === i;
          return (
            <button
              key={view.label}
              onClick={() => onViewChange(i)}
              title={view.label}
              className="flex items-center justify-center rounded-[8px] transition-colors flex-1 h-[44px]"
              style={{ background: isActive ? "#e6f7ff" : "transparent" }}
            >
              <img
                src={isActive ? view.activeIcon : view.inactiveIcon}
                alt={view.label}
                className="w-[32px] h-[32px] object-contain"
              />
            </button>
          );
        })}

        {/* Expand/collapse */}
        <button
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-center justify-center w-[36px] h-[44px] rounded-[8px] hover:bg-gray-50 transition-colors shrink-0"
        >
          <img
            src={iconChevronDown}
            alt="Toggle"
            className="w-[16px] h-[16px] object-contain transition-transform"
            style={{ transform: isExpanded ? "none" : "rotate(-90deg)" }}
          />
        </button>
      </div>

      {/* Layer list */}
      {isExpanded && (
        <div className="flex flex-col gap-[6px] p-[10px]">
          {pretreatmentLayer && (
            <LayerRow
              label={pretreatmentLayer.label}
              state={ptState}
              highlight={true}
              onChange={(s) => onLayerStatesChange?.({ ...layerStates, pretreatment: s })}
            />
          )}
          {treatmentLayer && (
            <LayerRow
              label={treatmentLayer.label}
              state={txState}
              onChange={(s) => onLayerStatesChange?.({ ...layerStates, treatment: s })}
            />
          )}
          {additionalLayer && (
            <LayerRow
              label={additionalLayer.label}
              state={addState}
              onChange={(s) => onLayerStatesChange?.({ ...layerStates, additional: s })}
            />
          )}
          {scannedLayers.length === 0 && (
            <div className="text-[12px] text-gray-400 text-center py-[8px]" style={{ fontFamily: "'Roboto', sans-serif" }}>
              No layers available
            </div>
          )}
        </div>
      )}
    </div>
  );
}
