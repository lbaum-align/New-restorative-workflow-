import { ARCH } from "./assets";
import { ToothPermanent } from "./ToothPermanent";
import { TEETH, type ToothKey } from "./teeth";

/**
 * Position + size of every upper tooth on the arch, keyed by its exact
 * catalog name. `useGroupAsset` marks the upper-left first molar, which ships
 * as a single pre-composed artwork instead of a standard tooth SVG.
 */
const UPPER_LAYOUT: { key: ToothKey; className: string; useGroupAsset?: boolean }[] = [
  { key: "UR_centralIncisor", className: "absolute h-[32.039px] left-[74.34px] top-0 w-[30.554px]" },
  { key: "UL_centralIncisor", className: "absolute h-[32.039px] left-[103.46px] top-0 w-[30.554px]" },
  { key: "UR_3rdMolar", className: "absolute h-[31px] left-0 top-[150.41px] w-[30px]" },
  { key: "UL_3rdMolar", className: "absolute h-[31px] left-[178px] top-[150px] w-[30px]" },
  { key: "UR_2ndMolar", className: "absolute h-[33px] left-[4px] top-[119.41px] w-[31px]" },
  { key: "UL_2ndMolar", className: "absolute h-[33px] left-[173px] top-[119px] w-[31px]" },
  { key: "UR_1stMolar", className: "absolute h-[36px] left-[12px] top-[87.41px] w-[33px]" },
  { key: "UL_1stMolar", className: "absolute h-[36px] left-[163px] top-[87px] w-[33px]", useGroupAsset: true },
  { key: "UR_lateralIncisor", className: "absolute h-[30px] left-[54px] top-[10px] w-[24px]" },
  { key: "UL_lateralIncisor", className: "absolute h-[30px] left-[130px] top-[10px] w-[24px]" },
  { key: "UR_canine", className: "absolute h-[28px] left-[40px] top-[26.41px] w-[26px]" },
  { key: "UL_canine", className: "absolute h-[28px] left-[142px] top-[26px] w-[26px]" },
  { key: "UR_1stPremolar", className: "absolute h-[25px] left-[30px] top-[46.41px] w-[26px]" },
  { key: "UL_1stPremolar", className: "absolute left-[153px] size-[25px] top-[46px]" },
  { key: "UR_2ndPremolar", className: "absolute h-[23px] left-[22px] top-[67.41px] w-[27px]" },
  { key: "UL_2ndPremolar", className: "absolute h-[23px] left-[159px] top-[67px] w-[27px]" },
];

/** The upper arch: pink gums plus every named, individually-placed tooth. */
export function UpperJaw() {
  return (
    <div className="relative flex h-[186px] w-[214px] shrink-0 flex-col items-center justify-center">
      <div className="relative h-[180.811px] w-[208.061px] shrink-0">
        {/* Gum fill */}
        <div className="absolute left-1/2 top-[calc(50%+4px)] h-[174px] w-[182px] -translate-x-1/2 -translate-y-1/2">
          <img alt="" className="absolute inset-0 block max-w-none size-full" src={ARCH.upperGums} />
        </div>
        {/* Teeth */}
        <div className="absolute left-1/2 top-1/2 h-[180.81px] w-[208.06px] -translate-x-1/2 -translate-y-1/2">
          {UPPER_LAYOUT.map(({ key, className, useGroupAsset }) => {
            const tooth = TEETH[key];
            const shared = {
              className,
              title: tooth.name,
              "data-tooth": key,
              "data-fdi": tooth.fdi,
              "data-universal": tooth.universal,
            };
            if (useGroupAsset) {
              return (
                <div key={key} {...shared}>
                  <div className="absolute inset-[-1.39%_-1.52%]">
                    <img alt={tooth.name} className="block max-w-none size-full" src={ARCH.upperFirstMolarLeft} />
                  </div>
                </div>
              );
            }
            return <ToothPermanent key={key} {...shared} side={tooth.side} tooth={tooth.type} />;
          })}
        </div>
      </div>
    </div>
  );
}
