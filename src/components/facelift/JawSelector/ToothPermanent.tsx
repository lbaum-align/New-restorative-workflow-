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

function toothSrc(arch: Arch, tooth: ToothName): string {
  if (arch === "Lower") return LOWER_TEETH.canineLeft;
  const t = UPPER_TEETH;
  switch (tooth) {
    case "Central incisor": return t.centralIncisorRight;
    case "Lateral incisor": return t.lateralIncisorRight;
    case "Canine":          return t.canineRight;
    case "1st premolar":    return t.firstPremolarRight;
    case "2nd premolar":    return t.secondPremolarRight;
    case "1st molar":       return t.firstMolarRight;
    case "2nd molar":       return t.secondMolarRight;
    case "3rd molar":       return t.thirdMolarRight;
  }
}

export function ToothPermanent({
  className,
  arch = "Upper",
  side = "Right",
  tooth = "2nd premolar",
  ...rest
}: ToothPermanentProps) {
  return (
    <div className={className} {...rest}>
      <div className="absolute inset-[-1.3%_-1.4%]">
        <img
          alt={typeof rest.title === "string" ? rest.title : ""}
          className="block max-w-none size-full"
          src={toothSrc(arch, tooth)}
          style={side === "Left" ? { transform: "scaleX(-1)" } : undefined}
        />
      </div>
    </div>
  );
}
