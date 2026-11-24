import type { ComponentPropsWithoutRef } from "react";
import { UPPER_TEETH, LOWER_TEETH } from "./assets";

type Arch = "Upper" | "Lower";
type Side = "Left" | "Right";
type ToothName =
  | "1st molar"
  | "1st premolar"
  | "2nd molar"
  | "2nd premolar"
  | "3rd molar"
  | "Canine"
  | "Central incisor"
  | "Lateral incisor";

type ToothPermanentProps = ComponentPropsWithoutRef<"div"> & {
  arch?: Arch;
  side?: Side;
  tooth?: ToothName;
};

/** Picks the correct tooth SVG for a given arch/side/tooth combination. */
function toothSrc(arch: Arch, side: Side, tooth: ToothName): string {
  if (arch === "Lower") return LOWER_TEETH.canineLeft;
  const t = UPPER_TEETH;
  switch (tooth) {
    case "Central incisor":
      return side === "Left" ? t.centralIncisorLeft : t.centralIncisorRight;
    case "Lateral incisor":
      return side === "Left" ? t.lateralIncisorLeft : t.lateralIncisorRight;
    case "Canine":
      return side === "Left" ? t.canineLeft : t.canineRight;
    case "1st premolar":
      return side === "Left" ? t.firstPremolarLeft : t.firstPremolarRight;
    case "2nd premolar":
      return side === "Left" ? t.secondPremolarLeft : t.secondPremolarRight;
    case "1st molar":
      return t.firstMolarRight;
    case "2nd molar":
      return side === "Left" ? t.secondMolarLeft : t.secondMolarRight;
    case "3rd molar":
      return side === "Left" ? t.thirdMolarLeft : t.thirdMolarRight;
  }
}

/**
 * A single permanent tooth. Position + size are supplied by the parent through
 * `className`; this component only resolves and renders the right artwork.
 */
export function ToothPermanent({ className, arch = "Upper", side = "Right", tooth = "2nd premolar", ...rest }: ToothPermanentProps) {
  return (
    <div className={className} {...rest}>
      <div className="absolute inset-[-1.3%_-1.4%]">
        <img alt={typeof rest.title === "string" ? rest.title : ""} className="block max-w-none size-full" src={toothSrc(arch, side, tooth)} />
      </div>
    </div>
  );
}
