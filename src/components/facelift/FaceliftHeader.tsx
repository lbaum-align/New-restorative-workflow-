import { useState } from "react";
import SettingsModal from "../SettingsModal";
import iconHome from "../../assets/facelift/icon-home.svg";
import iconCamera from "../../assets/facelift/icon-camera.svg";
import iconAlarm from "../../assets/facelift/icon-alarm.svg";
import iconHelp from "../../assets/facelift/icon-help.svg";
import iconBattery from "../../assets/facelift/icon-battery.svg";
import iconSettings from "../../assets/facelift/icon-settings.svg";
import wizardActive from "../../assets/facelift/wizard-active.svg";
import wizardComplete from "../../assets/facelift/wizard-complete.svg";
import wizardIncomplete from "../../assets/facelift/wizard-incomplete.svg";
import wizardInactive from "../../assets/facelift/wizard-inactive.svg";

const STEPS = ["Info", "Scan", "View", "Send"];

function getStepBg(i: number, activeStep: number): string {
  if (i < activeStep) return wizardComplete;
  if (i === activeStep) return wizardActive;
  if (i === activeStep + 1) return wizardIncomplete;
  return wizardInactive;
}

function getStepTextColor(i: number, activeStep: number): string {
  if (i === activeStep) return "white";
  if (i < activeStep) return "rgba(0,0,0,0.63)";
  if (i === activeStep + 1) return "rgba(0,0,0,0.93)";
  return "rgba(0,0,0,0.44)";
}

interface FaceliftHeaderProps {
  /** 0=Info, 1=Scan, 2=View, 3=Send */
  activeStep: number;
  uiVariant?: "legacy" | "facelift";
  onToggleUiVariant?: () => void;
  onGoHome?: () => void;
  onNavigateToRx?: () => void;
  onNavigateToScan?: () => void;
  onNavigateToView?: () => void;
  onNavigateToSummary?: () => void;
  /** Override the built-in Settings modal */
  onSettingsClick?: () => void;
  canvasBg?: string;
  onCanvasBgChange?: (color: string) => void;
  scanAssistEnabled?: boolean;
  onScanAssistEnabledChange?: (v: boolean) => void;
  hideVariantBadge?: boolean;
}

export default function FaceliftHeader({
  activeStep,
  uiVariant,
  onToggleUiVariant,
  onGoHome,
  onNavigateToRx,
  onNavigateToScan,
  onNavigateToView,
  onNavigateToSummary,
  onSettingsClick,
  canvasBg,
  onCanvasBgChange,
  scanAssistEnabled,
  onScanAssistEnabledChange,
  hideVariantBadge,
}: FaceliftHeaderProps) {
  const stepCallbacks = [onNavigateToRx, onNavigateToScan, onNavigateToView, onNavigateToSummary];
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div
      className="bg-white border-b border-[rgba(0,0,0,0.09)] flex items-center justify-between sticky top-0 z-[250] shrink-0"
      style={{ paddingLeft: 16, paddingRight: 16, paddingTop: 8, paddingBottom: 8 }}
    >
      {/* Left: home + divider + "New Scan" label */}
      <div className="flex items-center gap-[4px] shrink-0">
        <button
          onClick={onGoHome}
          className="flex items-center justify-center rounded-[8px] hover:bg-[#f4f4f4] transition-colors shrink-0"
          style={{ width: 60, height: 60, padding: 12 }}
          title="Home"
        >
          <img src={iconHome} alt="Home" style={{ width: 24, height: 24 }} />
        </button>

        <div style={{ width: 1, height: 40, background: "#e9e9e9", flexShrink: 0 }} />

        <div
          className="flex items-center justify-center rounded-[8px]"
          style={{ height: 60, padding: "12px 8px", gap: 8 }}
        >
          <span
            style={{
              fontFamily: "'Roboto', sans-serif",
              fontWeight: 500,
              fontSize: 20,
              lineHeight: "32px",
              color: "#121212",
              whiteSpace: "nowrap",
            }}
          >
            New Scan
          </span>
        </div>
      </div>

      {/* Center: wizard (absolutely centered) */}
      <div
        className="absolute"
        style={{
          left: "50%",
          top: "50%",
          transform: "translateX(-50%) translateY(-50%)",
        }}
      >
        <div className="flex items-center" style={{ height: 60 }}>
          {STEPS.map((label, i) => {
            const isLast = i === STEPS.length - 1;
            const bg = getStepBg(i, activeStep);
            const textColor = getStepTextColor(i, activeStep);
            const cb = stepCallbacks[i];
            return (
              <div
                key={label}
                className="flex items-start shrink-0"
                style={{
                  marginRight: isLast ? 0 : -32,
                  zIndex: STEPS.length - i,
                  position: "relative",
                  height: 60,
                }}
              >
                <button
                  onClick={cb}
                  className="relative flex items-center justify-center isolate focus:outline-none shrink-0"
                  style={{ width: 176, height: 60 }}
                  title={label}
                >
                  {/* Text layer — rendered above background */}
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ zIndex: 2 }}
                  >
                    <span
                      style={{
                        fontFamily: "'Roboto', sans-serif",
                        fontWeight: 500,
                        fontSize: 24,
                        lineHeight: "32px",
                        color: textColor,
                        paddingLeft: i > 0 ? 32 : 8,
                        paddingRight: 8,
                      }}
                    >
                      {label}
                    </span>
                  </div>

                  {/* Background arrow image */}
                  <div
                    className="absolute"
                    style={{
                      top: "-6.67%",
                      right: "-0.28%",
                      bottom: "-6.67%",
                      left: "-2.27%",
                      zIndex: 1,
                    }}
                  >
                    <img
                      src={bg}
                      alt=""
                      style={{ display: "block", width: "100%", height: "100%" }}
                    />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: toggle + icons */}
      <div className="flex items-center gap-[4px] shrink-0">
        {onToggleUiVariant && !hideVariantBadge && (
          <button
            onClick={onToggleUiVariant}
            className="flex items-center gap-[6px] rounded-[8px] text-[12px] font-medium transition-colors"
            style={{
              fontFamily: "'Roboto', sans-serif",
              background: uiVariant === "facelift" ? "#009ACE" : "#f0f0f0",
              color: uiVariant === "facelift" ? "white" : "#3e3d40",
              padding: "5px 10px",
              marginRight: 8,
              border: "none",
            }}
            title="Toggle UI variant"
          >
            {uiVariant === "facelift" ? "Facelift" : "Legacy"}
          </button>
        )}

        {[
          { src: iconCamera, alt: "Camera" },
          { src: iconAlarm, alt: "Alarm" },
          { src: iconHelp, alt: "Help" },
          { src: iconBattery, alt: "Battery" },
          { src: iconSettings, alt: "Settings", onClick: onSettingsClick ?? (() => setShowSettings(true)) },
        ].map(({ src, alt, onClick }) => (
          <button
            key={alt}
            onClick={onClick}
            className="flex items-center justify-center rounded-[8px] hover:bg-[#f4f4f4] transition-colors shrink-0"
            style={{ width: 60, height: 60, padding: 12 }}
            title={alt}
          >
            <img src={src} alt={alt} style={{ width: 20, height: 20 }} />
          </button>
        ))}
      </div>

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          canvasBg={canvasBg}
          onCanvasBgChange={onCanvasBgChange}
          scanAssistEnabled={scanAssistEnabled}
          onScanAssistEnabledChange={onScanAssistEnabledChange}
        />
      )}
    </div>
  );
}
