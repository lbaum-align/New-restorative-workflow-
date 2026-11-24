// ---------------------------------------------------------------------------
// The three selectable regions of the jaw selector.
// These are the canonical names to use everywhere when iterating.
// ---------------------------------------------------------------------------
export const JAW_REGION = {
  UPPER_JAW: "upperJaw",
  LOWER_JAW: "lowerJaw",
  BITE: "bite",
} as const;

export type JawRegion = (typeof JAW_REGION)[keyof typeof JAW_REGION];

/** Human-readable labels (handy for aria-labels, tooltips, debugging). */
export const JAW_REGION_LABEL: Record<JawRegion, string> = {
  upperJaw: "Upper jaw",
  lowerJaw: "Lower jaw",
  bite: "Bite",
};

// ---------------------------------------------------------------------------
// Selection styling. Tweak these to change the look of the selected/hover
// states in one place. Border widths are kept identical across all regions.
// ---------------------------------------------------------------------------
export const SELECTION_COLOR = "#2b9fd8"; // active blue
export const HOVER_COLOR = "#bfe4f4"; // light blue hover

/** Solid 1px outline that traces the teeth/jaw silhouette (arches only). */
export const ARCH_BORDER_SELECTED =
  "[filter:drop-shadow(1px_0_0_#2b9fd8)_drop-shadow(-1px_0_0_#2b9fd8)_drop-shadow(0_1px_0_#2b9fd8)_drop-shadow(0_-1px_0_#2b9fd8)]";
export const ARCH_BORDER_HOVER =
  "hover:[filter:drop-shadow(1px_0_0_#bfe4f4)_drop-shadow(-1px_0_0_#bfe4f4)_drop-shadow(0_1px_0_#bfe4f4)_drop-shadow(0_-1px_0_#bfe4f4)]";

/** Matching 1px rounded ring for the rectangular bite button. */
export const BITE_RING_SELECTED = "shadow-[0_0_0_1px_#2b9fd8]";
export const BITE_RING_HOVER = "hover:shadow-[0_0_0_1px_#bfe4f4]";

/** Non-selected regions dim while another region is active. */
export const DIMMED_OPACITY = "opacity-45";
