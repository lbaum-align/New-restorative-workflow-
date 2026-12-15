import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { fl, flLabel, flField, flFieldText, flMenu } from "./facelift/faceliftStyles";
import iconChevronDown from "../assets/facelift/rx/chevron-down.svg";

const PROCEDURES = [
  "Study model",
  "Invisalign",
  "Fixed restorative",
  "Appliances",
  "Dentures",
  "Scan for surgical guide",
  "All on X",
];

/** Display labels used by the facelift (Flexible Rx) dropdown */
const PROCEDURE_LABELS: Record<string, string> = {
  Appliances: "Appliance",
  Dentures: "Dentures / Removable",
};

export default function Procedure({ 
  text = "Dentures",
  onProcedureChange,
  onEditClick,
  onExpandChange,
  expanded,
  variant = "legacy",
}: { 
  variant?: "legacy" | "facelift";
  text?: string;
  onProcedureChange?: (procedure: string) => void;
  onEditClick?: () => void;
  onExpandChange?: (isExpanded: boolean) => void;
  expanded?: boolean;
}) {
  const [selectedProcedure, setSelectedProcedure] = useState(text);
  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync with parent's text prop
  useEffect(() => {
    setSelectedProcedure(text);
  }, [text]);

  // Sync with parent's expanded prop
  useEffect(() => {
    if (expanded !== undefined) {
      setIsExpanded(expanded);
    }
  }, [expanded]);

  const handleToggle = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    if (onExpandChange) onExpandChange(newState);
  };

  const handleSelect = (procedure: string) => {
    setSelectedProcedure(procedure);
    setIsExpanded(false);
    if (onExpandChange) onExpandChange(false);
    if (onProcedureChange) onProcedureChange(procedure);
  };

  // Expose handleSelect via onProcedureChange prop for external use
  useEffect(() => {
    if (window) {
      (window as any).__procedureSelect = handleSelect;
    }
  }, []);

  // Close facelift dropdown on outside click
  useEffect(() => {
    if (variant !== "facelift" || !isExpanded) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
        if (onExpandChange) onExpandChange(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [variant, isExpanded, onExpandChange]);

  if (variant === "facelift") {
    return (
      <div ref={containerRef} className="relative w-full" data-name="Procedure">
        <div style={flLabel}>Treatment</div>
        <button
          type="button"
          onClick={handleToggle}
          style={{ ...flField({ focused: isExpanded }), cursor: "pointer" }}
          aria-haspopup="listbox"
          aria-expanded={isExpanded}
        >
          <span style={flFieldText(false)}>
            {PROCEDURE_LABELS[selectedProcedure] ?? selectedProcedure}
          </span>
          <img
            src={iconChevronDown}
            alt=""
            width={24}
            height={24}
            className={`shrink-0 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
          />
        </button>
        {isExpanded && (
          <div style={flMenu} role="listbox">
            {PROCEDURES.map((proc) => {
              const active = proc === selectedProcedure;
              return (
                <button
                  key={proc}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(proc)}
                  className="w-full text-left hover:bg-[#f4f4f4] transition-colors"
                  style={{
                    padding: "14px 16px",
                    fontFamily: fl.font,
                    fontSize: 18,
                    lineHeight: "28px",
                    color: fl.textPrimary,
                    background: active ? "rgba(0,154,206,0.08)" : undefined,
                    fontWeight: active ? 500 : 400,
                  }}
                >
                  {PROCEDURE_LABELS[proc] ?? proc}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0" data-name="Procedure">
      {/* Main Button */}
      <button
        onClick={handleToggle}
        className="bg-[#009ace] content-stretch flex h-[80px] items-center justify-center px-[20px] py-[17px] relative rounded-[6px] w-[302px] hover:opacity-90 transition-opacity cursor-pointer"
      >
        <div className="content-stretch flex items-center justify-between relative shrink-0 w-full gap-[12px]">
          <p className="font-['Roboto:Medium',sans-serif] font-medium leading-[30px] relative shrink-0 text-[24px] text-center text-white flex-1" style={{ fontVariationSettings: "'wdth' 100" }}>
            {selectedProcedure}
          </p>

          {/* Dropdown Chevron */}
          <div className="relative shrink-0 size-[32px] flex items-center justify-center">
            <ChevronDown
              size={24}
              color="white"
              strokeWidth={2}
              className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : "rotate-0"}`}
            />
          </div>
        </div>
      </button>
    </div>
  );
}