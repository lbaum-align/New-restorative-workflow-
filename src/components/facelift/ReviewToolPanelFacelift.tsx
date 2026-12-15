import { useRef, useState } from "react";
import iconLightFill from "../../assets/facelift/view/light-fill.svg";
import iconNiri from "../../assets/facelift/view/niri.svg";
import iconChevronRight32 from "../../assets/facelift/view/chevron-right-32.svg";
import iconZoomIn from "../../assets/facelift/view/zoom-in.svg";
import sliderThumb from "../../assets/facelift/view/slider-thumb.svg";
import imgNiriIocSprite from "../../assets/facelift/view/niri-ioc-sprite.png";
import imgIocColor from "../../assets/facelift/view/ioc-color.png";
import { fl } from "./faceliftStyles";

// Figma "camera NIRI" side panel (node 344:26487 › 8234:272690), shown while Review Tool is active.

const INTERACTIVE = "#009ace";

/** Vertical version of the Figma "Slider": 4px track, 32px thumb, 60px wide hit area. Value 0–100, 100 = top. */
function VerticalSlider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const pct = Math.max(0, Math.min(100, value));

  const setFromPointer = (clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const usable = r.height - 32;
    const v = usable > 0 ? ((r.bottom - 16 - clientY) / usable) * 100 : 0;
    onChange(Math.round(Math.max(0, Math.min(100, v))));
  };

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-orientation="vertical"
      tabIndex={0}
      className="relative flex flex-col-reverse items-center w-[60px] flex-1 min-h-[80px] cursor-pointer touch-none outline-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setFromPointer(e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromPointer(e.clientY);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(Math.min(100, pct + 5));
        if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(Math.max(0, pct - 5));
      }}
    >
      <div
        className="w-[4px] min-h-0 rounded-b-[4px] border-2 border-solid"
        style={{ flex: `${pct} 1 0`, borderColor: INTERACTIVE }}
      />
      <img src={sliderThumb} alt="" width={32} height={32} className="relative shrink-0 size-[32px] pointer-events-none" />
      <div
        className="w-[4px] min-h-0 rounded-t-[4px] border-2 border-solid"
        style={{ flex: `${100 - pct} 1 0`, borderColor: fl.borderSubtle }}
      />
    </div>
  );
}

interface ImageAdjust {
  brightness: number; // 0–100, 50 = neutral
  contrast: number; // 0–100, 50 = neutral
}

const toFilter = ({ brightness, contrast }: ImageAdjust) =>
  `brightness(${0.5 + brightness / 100}) contrast(${0.5 + contrast / 100})`;

function SliderGroup({ adjust, onChange, name }: { adjust: ImageAdjust; onChange: (a: ImageAdjust) => void; name: string }) {
  return (
    <div className="flex flex-1 min-h-0 flex-col items-center gap-[8px] py-[4px]">
      <img src={iconLightFill} alt="" width={24} height={24} />
      <VerticalSlider label={`${name} brightness`} value={adjust.brightness} onChange={(v) => onChange({ ...adjust, brightness: v })} />
      <img src={iconNiri} alt="" width={24} height={24} />
      <VerticalSlider label={`${name} contrast`} value={adjust.contrast} onChange={(v) => onChange({ ...adjust, contrast: v })} />
    </div>
  );
}

function ImageTile({
  children,
  zoomed,
  onZoom,
  label,
}: {
  children: React.ReactNode;
  zoomed: boolean;
  onZoom: () => void;
  label: string;
}) {
  return (
    <div className="relative flex flex-1 min-h-0 items-start justify-end overflow-clip p-[4px] rounded-[8px] w-full">
      {children}
      <button
        type="button"
        onClick={onZoom}
        aria-pressed={zoomed}
        title={zoomed ? `Show both images` : `Zoom ${label}`}
        className="relative flex items-center justify-center size-[60px] p-[12px] rounded-[8px] border-2 bg-white cursor-pointer hover:bg-[#f4f4f4]"
        style={{ borderColor: fl.borderSubtle }}
      >
        <img src={iconZoomIn} alt="" width={32} height={32} />
      </button>
    </div>
  );
}

export default function ReviewToolPanelFacelift() {
  const [collapsed, setCollapsed] = useState(false);
  const [zoomed, setZoomed] = useState<0 | 1 | null>(null);
  const [niriAdjust, setNiriAdjust] = useState<ImageAdjust>({ brightness: 50, contrast: 50 });
  const [colorAdjust, setColorAdjust] = useState<ImageAdjust>({ brightness: 50, contrast: 50 });

  const toggleZoom = (i: 0 | 1) => setZoomed((z) => (z === i ? null : i));

  return (
    <div
      className="bg-white rounded-[8px] flex h-full overflow-clip py-[8px] pr-[8px]"
      style={{ boxShadow: "8px 7px 7.3px 0 rgba(150,180,190,0.15), 0 14px 13.2px 0 rgba(124,173,190,0.08)" }}
      data-name="camera NIRI"
    >
      {/* Collapse strip */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        title={collapsed ? "Show images" : "Hide images"}
        className="flex items-center justify-center w-[32px] self-stretch border-r cursor-pointer shrink-0"
        style={{ borderColor: fl.borderSubtle }}
      >
        <img
          src={iconChevronRight32}
          alt=""
          width={32}
          height={32}
          style={{ transform: collapsed ? "rotate(180deg)" : "none" }}
        />
      </button>

      {!collapsed && (
        <>
          {/* Image adjustment sliders — one group per image */}
          <div className="flex flex-col gap-[8px] shrink-0 h-full">
            {zoomed !== 1 && <SliderGroup name="NIRI image" adjust={niriAdjust} onChange={setNiriAdjust} />}
            {zoomed !== 0 && <SliderGroup name="Color image" adjust={colorAdjust} onChange={setColorAdjust} />}
          </div>

          {/* NIRI + IOC images */}
          <div className="flex flex-col gap-[8px] h-full w-[390px] shrink-0">
            {zoomed !== 1 && (
              <ImageTile label="NIRI image" zoomed={zoomed === 0} onZoom={() => toggleZoom(0)}>
                <div className="absolute inset-0 rounded-[4px] overflow-hidden pointer-events-none" style={{ filter: toFilter(niriAdjust) }}>
                  <img alt="NIRI" className="absolute h-[262.51%] left-0 max-w-none top-[-15.59%] w-[102.37%]" src={imgNiriIocSprite} />
                </div>
              </ImageTile>
            )}
            {zoomed !== 0 && (
              <ImageTile label="color image" zoomed={zoomed === 1} onZoom={() => toggleZoom(1)}>
                <div className="absolute inset-0 rounded-[4px] overflow-hidden pointer-events-none" style={{ filter: toFilter(colorAdjust) }}>
                  <img alt="" className="absolute inset-0 size-full object-cover" src={imgIocColor} />
                  <img alt="Intraoral color" className="absolute h-[261.15%] left-0 max-w-none top-[-146%] w-[101.88%]" src={imgNiriIocSprite} />
                </div>
              </ImageTile>
            )}
          </div>
        </>
      )}
    </div>
  );
}
