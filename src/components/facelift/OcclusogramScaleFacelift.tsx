import { useState } from "react";
import { fl } from "./faceliftStyles";

import { OCC_COLORS, OCC_LABELS, occSwatchColor, type OccStep } from "../jaw-viewer/occlusogram";

// Figma "Occlusogram" legend (node 344:26289): 14-step distance color scale + 0.1/0.2 step tabs.
// Colors come from the same module the 3D heatmap uses, so legend and model always match.
const STEPS: OccStep[] = [0.1, 0.2];

interface OcclusogramScaleFaceliftProps {
  /** Controlled step; leave out to let the scale keep its own. */
  step?: OccStep;
  onStepChange?: (step: OccStep) => void;
}

export default function OcclusogramScaleFacelift({ step: stepProp, onStepChange }: OcclusogramScaleFaceliftProps = {}) {
  const [ownStep, setOwnStep] = useState<OccStep>(0.1);
  const step = stepProp ?? ownStep;
  const setStep = (s: OccStep) => { setOwnStep(s); onStepChange?.(s); };

  return (
    <div
      className="bg-white rounded-[8px] p-[12px] flex items-center gap-[16px]"
      style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.13))" }}
      data-name="Occlusogram scale"
    >
      <div className="flex flex-col gap-[4px]">
        <div className="flex">
          {OCC_COLORS.map((c, i) => (
            <div
              key={c}
              className="h-[20px] w-[69px]"
              style={{
                background: occSwatchColor(i, step),
                borderTopLeftRadius: i === 0 ? 4 : 0,
                borderBottomLeftRadius: i === 0 ? 4 : 0,
                borderTopRightRadius: i === OCC_COLORS.length - 1 ? 4 : 0,
                borderBottomRightRadius: i === OCC_COLORS.length - 1 ? 4 : 0,
              }}
            />
          ))}
        </div>
        <div className="flex">
          {OCC_LABELS.map((l) => (
            <span
              key={l}
              className="w-[69px] text-center"
              style={{ fontFamily: fl.font, fontSize: 16, lineHeight: "24px", color: fl.textPrimary }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      <div className="flex p-[4px] rounded-[8px] shrink-0" style={{ background: fl.fieldBg }} role="tablist">
        {STEPS.map((s) => {
          const selected = step === s;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setStep(s)}
              className="h-[44px] w-[100px] rounded-[6px] cursor-pointer transition-colors"
              style={{
                background: selected ? fl.surface : "transparent",
                fontFamily: fl.font,
                fontSize: 16,
                color: selected ? fl.textPrimary : fl.textSecondary,
                boxShadow: selected ? "0 1px 3px rgba(0,0,0,0.1)" : undefined,
              }}
            >
              {s.toFixed(1)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
