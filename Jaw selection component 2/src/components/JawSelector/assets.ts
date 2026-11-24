// All SVG assets live in /public/assets. Filenames are the original Figma
// export hashes; the constant names below describe what each asset actually is.
const prefix = "/assets";

/** Individual permanent teeth used to build the upper arch. */
export const UPPER_TEETH = {
  centralIncisorRight: `${prefix}/c3f85.svg`,
  centralIncisorLeft: `${prefix}/c24c8.svg`,
  lateralIncisorRight: `${prefix}/7e0b7.svg`,
  lateralIncisorLeft: `${prefix}/80f2b.svg`,
  canineRight: `${prefix}/76b03.svg`,
  canineLeft: `${prefix}/be1d2.svg`,
  firstPremolarRight: `${prefix}/9d02f.svg`,
  firstPremolarLeft: `${prefix}/52a43.svg`,
  secondPremolarRight: `${prefix}/1f232.svg`,
  secondPremolarLeft: `${prefix}/b7c7e.svg`,
  firstMolarRight: `${prefix}/6d228.svg`,
  secondMolarRight: `${prefix}/0a5b5.svg`,
  secondMolarLeft: `${prefix}/b9515.svg`,
  thirdMolarRight: `${prefix}/93812.svg`,
  thirdMolarLeft: `${prefix}/b3991.svg`,
} as const;

export const LOWER_TEETH = {
  canineLeft: `${prefix}/57576.svg`,
} as const;

/** Full arch background artwork. */
export const ARCH = {
  /** Pink gum fill behind the upper teeth. */
  upperGums: `${prefix}/ef264.svg`,
  /** The single upper-left first molar rendered as a standalone group. */
  upperFirstMolarLeft: `${prefix}/71efe.svg`,
  /** Entire lower jaw (gums + teeth) as one image. */
  lowerArch: `${prefix}/fe8b0.svg`,
} as const;

/** The small teeth icon drawn inside the centered "bite" button. */
export const BITE_ICON = {
  lowerLeftGroupA: `${prefix}/f2f65.svg`,
  lowerLeftGroupB: `${prefix}/0025f.svg`,
  lowerLeftGroupC: `${prefix}/22785.svg`,
  lowerRightGroupA: `${prefix}/b86b8.svg`,
  lowerRightGroupB: `${prefix}/ef054.svg`,
  lowerRightGroupC: `${prefix}/a099f.svg`,
  upperLeftGroupA: `${prefix}/11d40.svg`,
  upperLeftGroupB: `${prefix}/af176.svg`,
  upperLeftGroupC: `${prefix}/8b32c.svg`,
  upperRightGroupA: `${prefix}/578a4.svg`,
  upperRightGroupB: `${prefix}/fb7ff.svg`,
  upperRightGroupC: `${prefix}/4cb96.svg`,
} as const;
