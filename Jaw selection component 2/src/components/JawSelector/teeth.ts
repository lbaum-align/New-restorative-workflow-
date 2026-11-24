// ---------------------------------------------------------------------------
// Dental nomenclature for every tooth in the selector.
//
// Each tooth carries three exact identifiers:
//   - fdi:       FDI World Dental Federation two-digit notation (e.g. 11)
//   - universal: US Universal Numbering System (1–32)
//   - name:      full anatomical name (e.g. "Upper right central incisor")
//
// Quadrants: UR = upper right, UL = upper left, LL = lower left, LR = lower right
// (as seen from the patient — the patient's right is on the viewer's left).
// ---------------------------------------------------------------------------

export type Quadrant = "UR" | "UL" | "LL" | "LR";

export type ToothType =
  | "Central incisor"
  | "Lateral incisor"
  | "Canine"
  | "1st premolar"
  | "2nd premolar"
  | "1st molar"
  | "2nd molar"
  | "3rd molar";

export type ToothKey =
  // Upper right
  | "UR_centralIncisor" | "UR_lateralIncisor" | "UR_canine" | "UR_1stPremolar" | "UR_2ndPremolar" | "UR_1stMolar" | "UR_2ndMolar" | "UR_3rdMolar"
  // Upper left
  | "UL_centralIncisor" | "UL_lateralIncisor" | "UL_canine" | "UL_1stPremolar" | "UL_2ndPremolar" | "UL_1stMolar" | "UL_2ndMolar" | "UL_3rdMolar"
  // Lower left
  | "LL_centralIncisor" | "LL_lateralIncisor" | "LL_canine" | "LL_1stPremolar" | "LL_2ndPremolar" | "LL_1stMolar" | "LL_2ndMolar" | "LL_3rdMolar"
  // Lower right
  | "LR_centralIncisor" | "LR_lateralIncisor" | "LR_canine" | "LR_1stPremolar" | "LR_2ndPremolar" | "LR_1stMolar" | "LR_2ndMolar" | "LR_3rdMolar";

export interface ToothInfo {
  key: ToothKey;
  fdi: number;
  universal: number;
  quadrant: Quadrant;
  type: ToothType;
  /** Anatomical side of the arch this tooth belongs to. */
  side: "Left" | "Right";
  name: string;
}

const QUADRANT_WORD: Record<Quadrant, string> = {
  UR: "Upper right",
  UL: "Upper left",
  LL: "Lower left",
  LR: "Lower right",
};

function make(key: ToothKey, quadrant: Quadrant, type: ToothType, fdi: number, universal: number): ToothInfo {
  return {
    key,
    fdi,
    universal,
    quadrant,
    type,
    side: quadrant === "UR" || quadrant === "LR" ? "Right" : "Left",
    name: `${QUADRANT_WORD[quadrant]} ${type.toLowerCase()}`,
  };
}

/** The full permanent dentition, keyed for easy lookup. */
export const TEETH: Record<ToothKey, ToothInfo> = {
  // Upper right — FDI 11–18, Universal 8→1
  UR_centralIncisor: make("UR_centralIncisor", "UR", "Central incisor", 11, 8),
  UR_lateralIncisor: make("UR_lateralIncisor", "UR", "Lateral incisor", 12, 7),
  UR_canine: make("UR_canine", "UR", "Canine", 13, 6),
  UR_1stPremolar: make("UR_1stPremolar", "UR", "1st premolar", 14, 5),
  UR_2ndPremolar: make("UR_2ndPremolar", "UR", "2nd premolar", 15, 4),
  UR_1stMolar: make("UR_1stMolar", "UR", "1st molar", 16, 3),
  UR_2ndMolar: make("UR_2ndMolar", "UR", "2nd molar", 17, 2),
  UR_3rdMolar: make("UR_3rdMolar", "UR", "3rd molar", 18, 1),

  // Upper left — FDI 21–28, Universal 9→16
  UL_centralIncisor: make("UL_centralIncisor", "UL", "Central incisor", 21, 9),
  UL_lateralIncisor: make("UL_lateralIncisor", "UL", "Lateral incisor", 22, 10),
  UL_canine: make("UL_canine", "UL", "Canine", 23, 11),
  UL_1stPremolar: make("UL_1stPremolar", "UL", "1st premolar", 24, 12),
  UL_2ndPremolar: make("UL_2ndPremolar", "UL", "2nd premolar", 25, 13),
  UL_1stMolar: make("UL_1stMolar", "UL", "1st molar", 26, 14),
  UL_2ndMolar: make("UL_2ndMolar", "UL", "2nd molar", 27, 15),
  UL_3rdMolar: make("UL_3rdMolar", "UL", "3rd molar", 28, 16),

  // Lower left — FDI 31–38, Universal 24→17
  LL_centralIncisor: make("LL_centralIncisor", "LL", "Central incisor", 31, 24),
  LL_lateralIncisor: make("LL_lateralIncisor", "LL", "Lateral incisor", 32, 23),
  LL_canine: make("LL_canine", "LL", "Canine", 33, 22),
  LL_1stPremolar: make("LL_1stPremolar", "LL", "1st premolar", 34, 21),
  LL_2ndPremolar: make("LL_2ndPremolar", "LL", "2nd premolar", 35, 20),
  LL_1stMolar: make("LL_1stMolar", "LL", "1st molar", 36, 19),
  LL_2ndMolar: make("LL_2ndMolar", "LL", "2nd molar", 37, 18),
  LL_3rdMolar: make("LL_3rdMolar", "LL", "3rd molar", 38, 17),

  // Lower right — FDI 41–48, Universal 25→32
  LR_centralIncisor: make("LR_centralIncisor", "LR", "Central incisor", 41, 25),
  LR_lateralIncisor: make("LR_lateralIncisor", "LR", "Lateral incisor", 42, 26),
  LR_canine: make("LR_canine", "LR", "Canine", 43, 27),
  LR_1stPremolar: make("LR_1stPremolar", "LR", "1st premolar", 44, 28),
  LR_2ndPremolar: make("LR_2ndPremolar", "LR", "2nd premolar", 45, 29),
  LR_1stMolar: make("LR_1stMolar", "LR", "1st molar", 46, 30),
  LR_2ndMolar: make("LR_2ndMolar", "LR", "2nd molar", 47, 31),
  LR_3rdMolar: make("LR_3rdMolar", "LR", "3rd molar", 48, 32),
};

export const UPPER_TEETH_KEYS: ToothKey[] = [
  "UR_3rdMolar", "UR_2ndMolar", "UR_1stMolar", "UR_2ndPremolar", "UR_1stPremolar", "UR_canine", "UR_lateralIncisor", "UR_centralIncisor",
  "UL_centralIncisor", "UL_lateralIncisor", "UL_canine", "UL_1stPremolar", "UL_2ndPremolar", "UL_1stMolar", "UL_2ndMolar", "UL_3rdMolar",
];

export const LOWER_TEETH_KEYS: ToothKey[] = [
  "LR_3rdMolar", "LR_2ndMolar", "LR_1stMolar", "LR_2ndPremolar", "LR_1stPremolar", "LR_canine", "LR_lateralIncisor", "LR_centralIncisor",
  "LL_centralIncisor", "LL_lateralIncisor", "LL_canine", "LL_1stPremolar", "LL_2ndPremolar", "LL_1stMolar", "LL_2ndMolar", "LL_3rdMolar",
];

/**
 * The bite button is a schematic front view: it shows only the six anterior
 * teeth of each arch (central incisor, lateral incisor, canine per side).
 */
export const BITE_TEETH_KEYS: ToothKey[] = [
  // upper anteriors
  "UR_canine", "UR_lateralIncisor", "UR_centralIncisor",
  "UL_centralIncisor", "UL_lateralIncisor", "UL_canine",
  // lower anteriors
  "LR_canine", "LR_lateralIncisor", "LR_centralIncisor",
  "LL_centralIncisor", "LL_lateralIncisor", "LL_canine",
];
