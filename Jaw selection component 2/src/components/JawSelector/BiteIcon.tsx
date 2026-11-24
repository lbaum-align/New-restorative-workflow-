import { BITE_ICON } from "./assets";

/** One mirrored group inside the bite icon (right-side groups are flipped). */
function IconGroup({ src, inset, innerInset, flip = false }: { src: string; inset: string; innerInset: string; flip?: boolean }) {
  const img = (
    <div className="relative size-full">
      <div className={`absolute ${innerInset}`}>
        <img alt="" className="block max-w-none size-full" src={src} />
      </div>
    </div>
  );
  if (!flip) {
    return (
      <div className={`absolute ${inset}`}>
        <div className={`absolute ${innerInset}`}>
          <img alt="" className="block max-w-none size-full" src={src} />
        </div>
      </div>
    );
  }
  return (
    <div className={`absolute flex ${inset} items-center justify-center`} style={{ containerType: "size" }}>
      <div className="-scale-x-100 flex-none h-[100cqh] w-[100cqw]">{img}</div>
    </div>
  );
}

/** The little upper/lower teeth graphic centered inside the bite button. */
export function BiteIcon() {
  return (
    <div className="absolute h-[34px] left-1/2 top-1/2 w-[80px] -translate-x-1/2 -translate-y-1/2">
      <div className="absolute inset-[1.23%_0_-1.23%_0]">
        {/* Lower anterior teeth (LL 31–33 / LR 41–43): central incisor, lateral incisor, canine per side */}
        <div className="absolute contents inset-[41.35%_9.99%_0.01%_10.29%]">
          <IconGroup src={BITE_ICON.lowerLeftGroupA} inset="inset-[41.35%_76.82%_5.31%_10.29%]" innerInset="inset-[-0.38%_-0.71%_-0.37%_-0.66%]" />
          <IconGroup src={BITE_ICON.lowerLeftGroupB} inset="inset-[52.57%_50.21%_0.01%_36.05%]" innerInset="inset-[-0.62%_-2.71%_-0.43%_-0.8%]" />
          <IconGroup src={BITE_ICON.lowerLeftGroupC} inset="inset-[52.53%_63.92%_3.8%_23.14%]" innerInset="inset-[-0.62%_-0.68%_-0.45%_-0.75%]" />
          <IconGroup src={BITE_ICON.lowerRightGroupA} inset="inset-[41.35%_9.99%_5.31%_77.12%]" innerInset="inset-[-0.38%_-0.71%_-0.37%_-0.66%]" flip />
          <IconGroup src={BITE_ICON.lowerRightGroupB} inset="inset-[52.57%_35.75%_0.01%_50.47%]" innerInset="inset-[-0.62%_-4.53%_-0.43%_-0.79%]" flip />
          <IconGroup src={BITE_ICON.lowerRightGroupC} inset="inset-[52.53%_22.84%_3.8%_64.22%]" innerInset="inset-[-0.62%_-0.68%_-0.45%_-0.75%]" flip />
        </div>
        {/* Upper anterior teeth (UL 21–23 / UR 11–13): central incisor, lateral incisor, canine per side */}
        <div className="absolute contents inset-[1.28%_0.44%_40.1%_0.22%]">
          <IconGroup src={BITE_ICON.upperLeftGroupA} inset="inset-[3.71%_86.1%_45.36%_0.22%]" innerInset="inset-[-2.89%_-4.57%]" />
          <IconGroup src={BITE_ICON.upperLeftGroupB} inset="inset-[4.19%_71.61%_45.15%_13.86%]" innerInset="inset-[-2.9%_-4.3%_-2.96%_-4.3%]" />
          <IconGroup src={BITE_ICON.upperLeftGroupC} inset="inset-[1.28%_50.44%_40.1%_28.53%]" innerInset="inset-[-2.51%_-2.97%]" />
          <IconGroup src={BITE_ICON.upperRightGroupA} inset="inset-[3.71%_0.44%_45.36%_85.88%]" innerInset="inset-[-2.89%_-4.57%]" flip />
          <IconGroup src={BITE_ICON.upperRightGroupB} inset="inset-[4.19%_14.08%_45.15%_71.39%]" innerInset="inset-[-2.9%_-4.3%_-2.96%_-4.3%]" flip />
          <IconGroup src={BITE_ICON.upperRightGroupC} inset="inset-[1.28%_28.76%_40.1%_50.22%]" innerInset="inset-[-2.51%_-2.97%]" flip />
        </div>
      </div>
    </div>
  );
}
