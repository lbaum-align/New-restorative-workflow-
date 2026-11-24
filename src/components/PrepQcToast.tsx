import { space, radius, font } from "../design-system/tokens";

interface PrepQcToastProps {
  /** The design has no close button; a press anywhere on the toast dismisses it early */
  onClose: () => void;
}

// Figma "Toast" (node 63:3600)
const STATUS_RED = "#FF3355";
const TEXT_GRAY_80 = "#3E3D40";

const roboto = { fontFamily: "Roboto, sans-serif", fontVariationSettings: '"wdth" 100' } as const;

export default function PrepQcToast({ onClose }: PrepQcToastProps) {
  return (
    <div
      role="status"
      onClick={onClose}
      className="flex items-stretch overflow-hidden bg-white cursor-pointer"
      style={{
        borderRadius: radius.sm,
        boxShadow: "0px 2px 4px 0px rgba(0,0,0,0.2), 0px 4px 16px 0px rgba(0,0,0,0.1)",
      }}
    >
      {/* Status indicator */}
      <div className="shrink-0" style={{ width: 12, background: STATUS_RED }} />
      {/* Body */}
      <div className="flex flex-col min-w-0" style={{ gap: space[1], padding: `${space[4]} ${space[5]}`, color: TEXT_GRAY_80 }}>
        <p style={{ ...roboto, margin: 0, fontSize: font.size.lg, fontWeight: font.weight.bold, lineHeight: "24px" }}>
          Visualization unavailable
        </p>
        <p style={{ ...roboto, margin: 0, fontSize: font.size.lg, fontWeight: font.weight.regular, lineHeight: "28px" }}>
          The system can’t generate this view with the currently available data
        </p>
      </div>
    </div>
  );
}
