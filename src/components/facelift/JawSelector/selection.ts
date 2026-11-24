export const JAW_REGION = {
  UPPER_JAW: "upperJaw",
  LOWER_JAW: "lowerJaw",
  BITE: "bite",
} as const;

export type JawRegion = (typeof JAW_REGION)[keyof typeof JAW_REGION];

export const JAW_REGION_LABEL: Record<JawRegion, string> = {
  upperJaw: "Upper jaw",
  lowerJaw: "Lower jaw",
  bite: "Bite",
};

export const SELECTION_COLOR = "#2b9fd8";
export const HOVER_COLOR = "#bfe4f4";

export const ARCH_BORDER_SELECTED =
  "[filter:drop-shadow(1px_0_0_#2b9fd8)_drop-shadow(-1px_0_0_#2b9fd8)_drop-shadow(0_1px_0_#2b9fd8)_drop-shadow(0_-1px_0_#2b9fd8)]";
export const ARCH_BORDER_HOVER =
  "hover:[filter:drop-shadow(1px_0_0_#bfe4f4)_drop-shadow(-1px_0_0_#bfe4f4)_drop-shadow(0_1px_0_#bfe4f4)_drop-shadow(0_-1px_0_#bfe4f4)]";

export const BITE_RING_SELECTED = "shadow-[0_0_0_1px_#2b9fd8]";
export const BITE_RING_HOVER = "hover:shadow-[0_0_0_1px_#bfe4f4]";

export const DIMMED_OPACITY = "opacity-45";
