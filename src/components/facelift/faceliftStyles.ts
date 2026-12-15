import type { CSSProperties } from "react";
import { color, radius } from "../../design-system/tokens";
import dotCrown from '../../assets/facelift/rx/dot-crown.svg';
import dotBridge from '../../assets/facelift/rx/dot-bridge.svg';
import dotVeneer from '../../assets/facelift/rx/dot-veneer.svg';
import dotInlay from '../../assets/facelift/rx/dot-inlay.svg';
import dotOnlay from '../../assets/facelift/rx/dot-onlay.svg';
import dotEggshell from '../../assets/facelift/rx/dot-eggshell.svg';
import dotMockup from '../../assets/facelift/rx/dot-mockup.svg';
import dotMissing from '../../assets/facelift/rx/dot-missing.svg';
import dotImplant from '../../assets/facelift/rx/dot-implant.svg';

/**
 * Facelift (Web-core "Flexible Rx") palette — mirrors the Figma variables
 * (backgrounds-main/*, text-main/*, borders-main/*) used by FaceliftHeader
 * and the Info (Rx) step.
 */
export const fl = {
  pageBg: "#f4f4f4",            // backgrounds-main/page-background
  surface: color.white,         // backgrounds-main/background-subtle-01
  fieldBg: "#f4f4f4",           // backgrounds-main/background-layer-02
  borderSubtle: "rgba(0,0,0,0.09)", // borders-main/border-subtle
  textPrimary: "#121212",       // text-main/text-primary
  textSecondary: "rgba(0,0,0,0.63)", // text-main/text-secondary
  textTertiary: "rgba(0,0,0,0.44)",  // text-main/text-tertiary
  focus: color.primary,         // focused-states/border-focus
  error: color.danger,          // text-interactive/text-error
  disabledBg: "rgba(0,0,0,0.04)",
  disabledText: "rgba(0,0,0,0.23)",
  font: "'Roboto', sans-serif",
} as const;

export const flCard: CSSProperties = {
  background: fl.surface,
  borderRadius: radius.md,
};

export const flLabel: CSSProperties = {
  fontFamily: fl.font,
  fontSize: 16,
  lineHeight: "24px",
  color: fl.textSecondary,
  paddingBottom: 8,
  display: "flex",
  gap: 4,
  whiteSpace: "nowrap",
};

export const flRequired: CSSProperties = {
  color: fl.error,
  fontSize: 12,
  lineHeight: "16px",
};

export function flField(opts: { focused?: boolean; bordered?: boolean } = {}): CSSProperties {
  const { focused = false, bordered = true } = opts;
  return {
    background: fl.fieldBg,
    border: `1px solid ${focused ? fl.focus : bordered ? fl.borderSubtle : "transparent"}`,
    borderRadius: radius.md,
    height: 60,
    padding: "0 16px",
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    boxSizing: "border-box",
    transition: "border-color 0.2s ease",
  };
}

export function flFieldText(placeholder: boolean): CSSProperties {
  return {
    flex: 1,
    minWidth: 0,
    fontFamily: fl.font,
    fontSize: 18,
    lineHeight: "28px",
    color: placeholder ? fl.textTertiary : fl.textPrimary,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textAlign: "left",
  };
}

export const flMenu: CSSProperties = {
  position: "absolute",
  top: "calc(100% + 4px)",
  left: 0,
  right: 0,
  background: fl.surface,
  borderRadius: radius.md,
  boxShadow: "0px 2px 12px 0px rgba(0,0,0,0.13)",
  zIndex: 1000,
  overflow: "hidden",
  padding: "8px 0",
};

export const flSecondaryButton: CSSProperties = {
  height: 60,
  minWidth: 60,
  padding: "12px 16px",
  border: `2px solid ${fl.borderSubtle}`,
  borderRadius: radius.md,
  background: fl.surface,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  fontFamily: fl.font,
  fontSize: 18,
  lineHeight: "28px",
  color: fl.textPrimary,
  cursor: "pointer",
};

/** Facelift (Flexible Rx) chip palette: pastel dot asset + light fill per treatment */
export const FACELIFT_TREATMENT_STYLE: Record<string, { dot: string; pastel: string; strong: string }> = {
  'Crown':         { dot: dotCrown,    pastel: '#CC7DD0', strong: '#9F00A7' },
  'Bridge':        { dot: dotBridge,   pastel: '#80E9E6', strong: '#4ECDC4' },
  'Veneer':        { dot: dotVeneer,   pastel: '#FCD693', strong: '#F0B547' },
  'Inlay':         { dot: dotInlay,    pastel: '#F9B9ED', strong: '#F08DC0' },
  'Onlay':         { dot: dotOnlay,    pastel: '#CFB190', strong: '#A67C52' },
  'Eggshell':      { dot: dotEggshell, pastel: '#8CC4FC', strong: '#4DA6FF' },
  'Mockup':        { dot: dotMockup,   pastel: '#B293FC', strong: '#6B3FA0' },
  'Missing':       { dot: dotMissing,  pastel: '#E5E5E5', strong: '#A0A0A0' },
  'Implant based': { dot: dotImplant,  pastel: '#FCBD96', strong: '#F28C5A' },
};
