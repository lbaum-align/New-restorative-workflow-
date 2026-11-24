import { useState } from "react";
import { BiteIcon } from "./BiteIcon";
import { UpperJaw } from "./UpperJaw";
import { LowerJaw } from "./LowerJaw";
import {
  ARCH_BORDER_HOVER,
  ARCH_BORDER_SELECTED,
  BITE_RING_HOVER,
  BITE_RING_SELECTED,
  DIMMED_OPACITY,
  JAW_REGION,
  JAW_REGION_LABEL,
  type JawRegion,
} from "./selection";

type JawSelectorProps = {
  /** Controlled selected region (optional). */
  value?: JawRegion | null;
  /** Fires whenever the selected region changes. */
  onChange?: (region: JawRegion | null) => void;
  className?: string;
};

/**
 * Dental jaw selector. Exactly one region can be active at a time:
 * `upperJaw`, `lowerJaw`, or `bite`. Clicking the active region clears it.
 */
export function JawSelector({ value, onChange, className }: JawSelectorProps) {
  const [internal, setInternal] = useState<JawRegion | null>(null);
  const selected = value !== undefined ? value : internal;

  const select = (region: JawRegion) => {
    const next = selected === region ? null : region;
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };

  const stateClasses = (region: JawRegion) => {
    const isSelected = selected === region;
    const isBite = region === JAW_REGION.BITE;
    return [
      "cursor-pointer outline-none transition-all duration-200",
      isBite ? "rounded-[16px]" : "",
      isBite
        ? isSelected
          ? BITE_RING_SELECTED
          : BITE_RING_HOVER
        : isSelected
          ? ARCH_BORDER_SELECTED
          : ARCH_BORDER_HOVER,
      selected && !isSelected ? DIMMED_OPACITY : "opacity-100",
    ].join(" ");
  };

  return (
    <div className={className ?? "relative flex flex-col items-center justify-center gap-[10px]"}>
      <div className="relative flex w-[224px] flex-col items-start">
        {/* Bite — centered button overlapping the two arches */}
        <button
          type="button"
          aria-label={JAW_REGION_LABEL.bite}
          aria-pressed={selected === JAW_REGION.BITE}
          onClick={() => select(JAW_REGION.BITE)}
          className={`absolute left-1/2 top-1/2 z-10 size-[68px] -translate-x-1/2 -translate-y-1/2 overflow-clip border border-[#8f8f8f] bg-[#ffd6d6] ${stateClasses(JAW_REGION.BITE)}`}
        >
          <BiteIcon />
        </button>

        {/* Upper jaw */}
        <button
          type="button"
          aria-label={JAW_REGION_LABEL.upperJaw}
          aria-pressed={selected === JAW_REGION.UPPER_JAW}
          onClick={() => select(JAW_REGION.UPPER_JAW)}
          className={`relative mb-[-4px] flex h-[194px] w-[224px] shrink-0 flex-col items-center justify-center ${stateClasses(JAW_REGION.UPPER_JAW)}`}
        >
          <UpperJaw />
        </button>

        {/* Lower jaw */}
        <button
          type="button"
          aria-label={JAW_REGION_LABEL.lowerJaw}
          aria-pressed={selected === JAW_REGION.LOWER_JAW}
          onClick={() => select(JAW_REGION.LOWER_JAW)}
          className={`relative flex h-[194px] w-[224px] shrink-0 flex-col items-center justify-center px-[24px] py-px ${stateClasses(JAW_REGION.LOWER_JAW)}`}
        >
          <LowerJaw />
        </button>
      </div>
    </div>
  );
}
