import { useState } from "react";
import { createPortal } from "react-dom";

import imgClose from "../assets/facelift/settings/close.svg";
import imgBrightness from "../assets/facelift/settings/brightness.svg";
import imgVolume from "../assets/facelift/settings/volume.svg";
import imgWifi from "../assets/facelift/settings/wifi.svg";
import imgTimezone from "../assets/facelift/settings/timezone.svg";
import imgScreencasting from "../assets/facelift/settings/screencasting.svg";
import imgScanSettings from "../assets/facelift/settings/scan-settings.svg";
import imgRxSettings from "../assets/facelift/settings/rx-settings.svg";
import imgSignatureSettings from "../assets/facelift/settings/signature-settings.svg";
import imgLocalization from "../assets/facelift/settings/localization.svg";
import imgAccountPairing from "../assets/facelift/settings/account-pairing.svg";
import imgPin from "../assets/facelift/settings/pin.svg";
import imgLoginSettings from "../assets/facelift/settings/login-settings.svg";
import imgDiagnostics from "../assets/facelift/settings/diagnostics.svg";
import imgLicense from "../assets/facelift/settings/license.svg";
import imgSystem from "../assets/facelift/settings/system.svg";
import imgSyncConfiguration from "../assets/facelift/settings/sync-configuration.svg";
import imgExportSettings from "../assets/facelift/settings/export-settings.svg";
import imgLuminaUpgrade from "../assets/facelift/settings/lumina-upgrade.svg";
import imgChevronLeft from "../assets/facelift/settings/chevron-left.svg";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SettingsModalProps {
  onClose: () => void;
  canvasBg?: string;
  onCanvasBgChange?: (color: string) => void;
  scanAssistEnabled?: boolean;
  onScanAssistEnabledChange?: (v: boolean) => void;
}

type SettingsPage = "main" | "scan-settings";

// ─── Shared style ─────────────────────────────────────────────────────────────

const ROBOTO: React.CSSProperties = {
  fontFamily: "'Roboto', sans-serif",
  fontVariationSettings: '"wdth" 100',
};

// ─── Primitives ───────────────────────────────────────────────────────────────

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button
        onClick={() => onChange(!on)}
        style={{
          position: "relative",
          width: 51,
          height: 31,
          borderRadius: 16,
          background: on ? "#009ACE" : "#D1D1D6",
          border: "none",
          cursor: "pointer",
          padding: 0,
          flexShrink: 0,
          transition: "background 0.2s",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 2,
            left: 2,
            width: 27,
            height: 27,
            borderRadius: "50%",
            background: "white",
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
            transform: on ? "translateX(20px)" : "translateX(0)",
            transition: "transform 0.2s",
          }}
        />
      </button>
      <span
        style={{
          ...ROBOTO,
          fontWeight: 400,
          fontSize: 18,
          color: on ? "#121212" : "rgba(0,0,0,0.63)",
          minWidth: 68,
        }}
      >
        {on ? "Enabled" : "Disabled"}
      </span>
    </div>
  );
}

function DropdownRow({ label, value, noBorder }: { label: string; value: string; noBorder?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        minHeight: 60,
        borderBottom: noBorder ? "none" : "1px solid rgba(0,0,0,0.09)",
        gap: 8,
      }}
    >
      <span style={{ ...ROBOTO, fontWeight: 500, fontSize: 18, color: "rgba(0,0,0,0.93)", flex: 1 }}>
        {label}
      </span>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "#F5F5F5",
          borderRadius: 8,
          padding: "8px 16px",
          minWidth: 244,
          border: "1px solid rgba(0,0,0,0.09)",
        }}
      >
        <span style={{ ...ROBOTO, fontWeight: 400, fontSize: 18, color: "#121212", flex: 1 }}>{value}</span>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M5 7.5L10 12.5L15 7.5" stroke="#121212" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

function ToggleRow({ label, on, onChange, noBorder }: { label: string; on: boolean; onChange: (v: boolean) => void; noBorder?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        minHeight: 60,
        borderBottom: noBorder ? "none" : "1px solid rgba(0,0,0,0.09)",
      }}
    >
      <span style={{ ...ROBOTO, fontWeight: 500, fontSize: 18, color: "#121212", flex: 1 }}>{label}</span>
      <Toggle on={on} onChange={onChange} />
    </div>
  );
}

function SettingsTile({
  icon,
  label,
  highlight,
  disabled,
  onClick,
}: {
  icon: string;
  label: string | React.ReactNode;
  highlight?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        borderRadius: 8,
        width: 120,
        paddingTop: 12,
        paddingBottom: 12,
        paddingLeft: 16,
        paddingRight: 16,
        background: highlight ? "#E6F7FF" : "transparent",
        cursor: disabled ? "default" : "pointer",
        border: "none",
        minHeight: 88,
        justifyContent: "flex-start",
        flexShrink: 0,
      }}
    >
      <div style={{ width: 32, height: 32, flexShrink: 0, position: "relative" }}>
        <img
          src={icon}
          alt=""
          style={{ width: "100%", height: "100%", display: "block", objectFit: "contain" }}
        />
      </div>
      <span
        style={{
          ...ROBOTO,
          fontWeight: 400,
          fontSize: 18,
          lineHeight: "28px",
          color: disabled ? "rgba(0,0,0,0.23)" : "#121212",
          textAlign: "center",
          whiteSpace: "pre-line",
        }}
      >
        {label}
      </span>
    </button>
  );
}

function SectionHead({ title }: { title: string }) {
  return (
    <p style={{ ...ROBOTO, fontWeight: 400, fontSize: 18, lineHeight: "28px", color: "rgba(0,0,0,0.63)", margin: 0 }}>
      {title}
    </p>
  );
}

function Divider() {
  return <div style={{ height: 1, width: "100%", background: "rgba(0,0,0,0.09)", flexShrink: 0 }} />;
}

// ─── Scan Settings Page ───────────────────────────────────────────────────────

function ScanSettingsPage({
  scanAssistEnabled = true,
  onScanAssistEnabledChange,
}: {
  scanAssistEnabled?: boolean;
  onScanAssistEnabledChange?: (v: boolean) => void;
}) {
  const [mirrorViewfinder, setMirrorViewfinder] = useState(false);
  const [showColor, setShowColor] = useState(true);
  const [enableGuidance, setEnableGuidance] = useState(true);
  const [sequenceFree, setSequenceFree] = useState(true);
  const [salivaDetection, setSalivaDetection] = useState(true);
  const [feedbackOrtho, setFeedbackOrtho] = useState(true);
  const [feedbackResto, setFeedbackResto] = useState(true);

  return (
    <div
      style={{
        paddingLeft: 76,
        paddingRight: 60,
        paddingTop: 16,
        width: "100%",
        overflowY: "auto",
        flex: 1,
        minHeight: 0,
      }}
    >
      <DropdownRow label="Scanning Position" value="Behind the patient" noBorder />
      <ToggleRow label="Mirror Viewfinder for upper Jaw" on={mirrorViewfinder} onChange={setMirrorViewfinder} noBorder />
      <ToggleRow label="Show color while scanning" on={showColor} onChange={setShowColor} noBorder />
      <DropdownRow label="Scan Order" value="Lower Jaw first" noBorder />
      <DropdownRow label="Restorative Jaw Order" value="Prepped Jaw first" noBorder />
      <ToggleRow label="Enable Sequence-Free Scan" on={sequenceFree} onChange={setSequenceFree} noBorder />
      <ToggleRow label="Saliva Detection" on={salivaDetection} onChange={setSalivaDetection} noBorder />

      <div style={{ paddingTop: 12, paddingBottom: 4 }}>
        <SectionHead title="Guidance Settings" />
      </div>
      <Divider />
      <ToggleRow
        label="Real time scan guiding"
        on={!!scanAssistEnabled}
        onChange={(v) => onScanAssistEnabledChange?.(v)}
        noBorder
      />
      <ToggleRow label="Enable guidance hints" on={enableGuidance} onChange={setEnableGuidance} noBorder />

      <div style={{ paddingTop: 12, paddingBottom: 4 }}>
        <SectionHead title="Additional Scan Feedback" />
      </div>
      <Divider />
      <ToggleRow label="Orthodontic" on={feedbackOrtho} onChange={setFeedbackOrtho} noBorder />
      <ToggleRow label="Restorative" on={feedbackResto} onChange={setFeedbackResto} noBorder />
    </div>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────

function MainPage({ onNavigate }: { onNavigate: (page: SettingsPage) => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, flex: 1, overflowY: "auto", minHeight: 0 }}>
      {/* Device Settings */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <SectionHead title="Device Settings" />
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          <SettingsTile icon={imgBrightness} label="Brightness" disabled />
          <SettingsTile icon={imgVolume} label="Volume" />
          <SettingsTile icon={imgWifi} label="WiFi" />
          <SettingsTile icon={imgTimezone} label="Time Zone" />
          <SettingsTile icon={imgScreencasting} label={"Screen\nCasting"} />
        </div>
      </div>

      <Divider />

      {/* User Settings */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <SectionHead title="User Settings" />
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          <SettingsTile
            icon={imgScanSettings}
            label={"Scan\nSettings"}
            onClick={() => onNavigate("scan-settings")}
          />
          <SettingsTile icon={imgRxSettings} label="RX Settings" />
          <SettingsTile icon={imgSignatureSettings} label={"Signature\nSettings"} />
          <SettingsTile icon={imgLocalization} label="Localization" />
          <SettingsTile icon={imgAccountPairing} label={"Account\npairing"} />
          <SettingsTile icon={imgPin} label="PIN" />
        </div>
      </div>

      <Divider />

      {/* System Settings */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 8 }}>
        <SectionHead title="System Settings" />
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          <SettingsTile icon={imgLoginSettings} label={"Login\nSettings"} />
          <SettingsTile icon={imgDiagnostics} label="Diagnostics" />
          <SettingsTile icon={imgLicense} label="License" />
          <SettingsTile icon={imgSystem} label="System" />
          <SettingsTile icon={imgSyncConfiguration} label={"Sync\nConfiguration"} />
          <SettingsTile icon={imgExportSettings} label={"Export\nSettings"} />
          <SettingsTile icon={imgLuminaUpgrade} label={"iTero Lumina\nupgrade"} />
        </div>
      </div>
    </div>
  );
}

// ─── SettingsModal ────────────────────────────────────────────────────────────

export default function SettingsModal({
  onClose,
  scanAssistEnabled,
  onScanAssistEnabledChange,
}: SettingsModalProps) {
  const [currentPage, setCurrentPage] = useState<SettingsPage>("main");

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 99999,
        pointerEvents: "auto",
        background: "rgba(0,0,0,0.4)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: 1000,
          maxHeight: "min(860px, 90vh)",
          background: "white",
          borderRadius: 16,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          padding: 24,
          gap: 0,
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 60,
            gap: 16,
            flexShrink: 0,
            marginBottom: 24,
          }}
        >
          {currentPage === "main" ? (
            <>
              <p
                style={{
                  ...ROBOTO,
                  fontWeight: 500,
                  fontSize: 24,
                  lineHeight: "36px",
                  color: "#121212",
                  flex: 1,
                  margin: 0,
                }}
              >
                Settings
              </p>
              <button
                onClick={onClose}
                style={{
                  width: 60,
                  height: 60,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  borderRadius: 8,
                  flexShrink: 0,
                  padding: 0,
                }}
              >
                <img src={imgClose} alt="Close" style={{ width: 32, height: 32, display: "block", objectFit: "contain" }} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setCurrentPage("main")}
                style={{
                  width: 60,
                  height: 60,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  borderRadius: 8,
                  flexShrink: 0,
                  padding: 0,
                }}
              >
                <img src={imgChevronLeft} alt="Back" style={{ width: 32, height: 32, display: "block", objectFit: "contain" }} />
              </button>
              <p
                style={{
                  ...ROBOTO,
                  fontWeight: 500,
                  fontSize: 24,
                  lineHeight: "36px",
                  color: "#121212",
                  flex: 1,
                  margin: 0,
                }}
              >
                Scan settings
              </p>
            </>
          )}
        </div>

        {/* Body */}
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {currentPage === "main" && <MainPage onNavigate={setCurrentPage} />}
          {currentPage === "scan-settings" && (
            <ScanSettingsPage
              scanAssistEnabled={scanAssistEnabled}
              onScanAssistEnabledChange={onScanAssistEnabledChange}
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
