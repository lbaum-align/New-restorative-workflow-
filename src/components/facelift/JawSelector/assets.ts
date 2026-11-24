import centralIncisorRight from "../../../assets/facelift/tooth-upper-right-central.svg";
import centralIncisorLeft from "../../../assets/facelift/tooth-upper-left-central.svg";
import lateralIncisorRight from "../../../assets/facelift/tooth-upper-right-lateral.svg";
import lateralIncisorLeft from "../../../assets/facelift/tooth-upper-left-lateral.svg";
import canineRight from "../../../assets/facelift/tooth-upper-right-canine.svg";
import canineLeft from "../../../assets/facelift/tooth-upper-left-canine.svg";
import firstPremolarRight from "../../../assets/facelift/tooth-upper-right-1st-premolar.svg";
import firstPremolarLeft from "../../../assets/facelift/tooth-upper-left-1st-premolar.svg";
import secondPremolarRight from "../../../assets/facelift/tooth-upper-right-2nd-premolar.svg";
import secondPremolarLeft from "../../../assets/facelift/tooth-upper-left-2nd-premolar.svg";
import firstMolarRight from "../../../assets/facelift/tooth-upper-right-1st-molar.svg";
import firstMolarLeft from "../../../assets/facelift/tooth-upper-left-1st-molar.svg";
import secondMolarRight from "../../../assets/facelift/tooth-upper-right-2nd-molar.svg";
import secondMolarLeft from "../../../assets/facelift/tooth-upper-left-2nd-molar.svg";
import thirdMolarRight from "../../../assets/facelift/tooth-upper-right-3rd-molar.svg";
import thirdMolarLeft from "../../../assets/facelift/tooth-upper-left-3rd-molar.svg";
import lowerLeftCanine from "../../../assets/facelift/tooth-lower-left-canine.svg";
import upperGums from "../../../assets/facelift/jaw-upper-ef264.svg";
import upperFirstMolarLeft from "../../../assets/facelift/tooth-upper-left-1st-molar.svg";
import lowerArch from "../../../assets/facelift/jaw-lower-arch.svg";

// Bite icon pieces (12 groups, lower and upper anterior teeth)
import biteG2917 from "../../../assets/facelift/bite-g2917.svg";
import biteG2918 from "../../../assets/facelift/bite-g2918.svg";
import biteG2919 from "../../../assets/facelift/bite-g2919.svg";
import biteG2920 from "../../../assets/facelift/bite-g2920.svg";
import biteG2921 from "../../../assets/facelift/bite-g2921.svg";
import biteG2922 from "../../../assets/facelift/bite-g2922.svg";
import biteG2932 from "../../../assets/facelift/bite-g2932.svg";
import biteG2933 from "../../../assets/facelift/bite-g2933.svg";
import biteG2934 from "../../../assets/facelift/bite-g2934.svg";
import biteG2935 from "../../../assets/facelift/bite-g2935.svg";
import biteG2936 from "../../../assets/facelift/bite-g2936.svg";
import biteG2937 from "../../../assets/facelift/bite-g2937.svg";

export const UPPER_TEETH = {
  centralIncisorRight,
  centralIncisorLeft,
  lateralIncisorRight,
  lateralIncisorLeft,
  canineRight,
  canineLeft,
  firstPremolarRight,
  firstPremolarLeft,
  secondPremolarRight,
  secondPremolarLeft,
  firstMolarRight,
  firstMolarLeft,
  secondMolarRight,
  secondMolarLeft,
  thirdMolarRight,
  thirdMolarLeft,
} as const;

export const LOWER_TEETH = {
  canineLeft: lowerLeftCanine,
} as const;

export const ARCH = {
  upperGums,
  upperFirstMolarLeft,
  lowerArch,
} as const;

export const BITE_ICON = {
  lowerLeftGroupA: biteG2917,
  lowerLeftGroupB: biteG2918,
  lowerLeftGroupC: biteG2919,
  lowerRightGroupA: biteG2920,
  lowerRightGroupB: biteG2921,
  lowerRightGroupC: biteG2922,
  upperLeftGroupA: biteG2932,
  upperLeftGroupB: biteG2933,
  upperLeftGroupC: biteG2934,
  upperRightGroupA: biteG2935,
  upperRightGroupB: biteG2936,
  upperRightGroupC: biteG2937,
} as const;
