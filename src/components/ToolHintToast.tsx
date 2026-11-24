import { space, radius, font } from "../design-system/tokens";

interface ToolHintToastProps {
  title: string;
}

// Figma "Toast" instruction variant (Multi-layer, node 4578:172544): title only, no status bar or buttons
const TEXT_GRAY_80 = "#3E3D40";

export default function ToolHintToast({ title }: ToolHintToastProps) {
  return (
    <div
      role="status"
      className="flex items-start overflow-hidden bg-white"
      style={{
        borderRadius: radius.sm,
        boxShadow: "0px 2px 4px 0px rgba(0,0,0,0.2), 0px 4px 16px 0px rgba(0,0,0,0.1)",
      }}
    >
      <div className="flex flex-col justify-center min-w-0" style={{ gap: space[3], padding: `${space[4]} ${space[5]}` }}>
        <p
          style={{
            margin: 0,
            fontFamily: "Avenir, 'Avenir Next', Roboto, sans-serif",
            fontSize: font.size["2xl"],
            fontWeight: font.weight.regular,
            lineHeight: "36px",
            color: TEXT_GRAY_80,
          }}
        >
          {title}
        </p>
      </div>
    </div>
  );
}
