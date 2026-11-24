import { ARCH } from "./assets";
import { LOWER_TEETH_KEYS } from "./teeth";

/**
 * The lower arch. The artwork ships as one pre-composed image, so individual
 * teeth are not separately positioned — but the exact teeth it depicts are
 * catalogued in `LOWER_TEETH_KEYS` (FDI 41–48 and 31–38) for reference.
 */
export function LowerJaw() {
  return (
    <div className="relative flex h-[184px] w-[214px] shrink-0 flex-col items-center justify-center" data-teeth={LOWER_TEETH_KEYS.join(" ")}>
      <div className="relative h-[172.413px] w-[204px] shrink-0">
        <div className="absolute inset-[-0.17%_-0.25%_-0.42%_-0.25%]">
          <img alt="" className="block max-w-none size-full" src={ARCH.lowerArch} />
        </div>
      </div>
    </div>
  );
}
