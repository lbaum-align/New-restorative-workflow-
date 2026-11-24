import { JawSelector, JAW_REGION, type JawRegion } from "./JawSelector";

type Jaw = "upper" | "lower" | "bite";

interface JawSelectorFaceliftProps {
  currentJaw: Jaw | null;
  onJawChange: (jaw: Jaw) => void;
}

const toRegion = (jaw: Jaw | null): JawRegion | null => {
  if (jaw === "upper") return JAW_REGION.UPPER_JAW;
  if (jaw === "lower") return JAW_REGION.LOWER_JAW;
  if (jaw === "bite") return JAW_REGION.BITE;
  return null;
};

const fromRegion = (region: JawRegion | null): Jaw | null => {
  if (region === JAW_REGION.UPPER_JAW) return "upper";
  if (region === JAW_REGION.LOWER_JAW) return "lower";
  if (region === JAW_REGION.BITE) return "bite";
  return null;
};

export default function JawSelectorFacelift({ currentJaw, onJawChange }: JawSelectorFaceliftProps) {
  return (
    <JawSelector
      value={toRegion(currentJaw)}
      onChange={(region) => {
        const jaw = fromRegion(region);
        if (jaw !== null) onJawChange(jaw);
      }}
    />
  );
}
