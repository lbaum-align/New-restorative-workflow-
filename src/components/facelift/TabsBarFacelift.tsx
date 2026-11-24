import { useState, useRef, useEffect } from "react";
import { Plus } from "lucide-react";

interface Tab {
  id: string;
  label: string;
  type: "treatment" | "bite" | "pre-treatment" | "additional";
  hasScanned?: boolean;
}

type AddTabType =
  | "Pre-treatment"
  | "Additional scan"
  | "Reference scan"
  | "Denture copy"
  | "Emergence profile"
  | "Treatment scan";

interface TabsBarFaceliftProps {
  tabs: Tab[];
  activeTabId: string;
  setActiveTabId: (id: string) => void;
  onAddTab: (type: AddTabType) => void;
  onDeleteTab?: (id: string) => void;
}

const ADD_OPTIONS: { label: string; type: AddTabType }[] = [
  { label: "Additional scan", type: "Additional scan" },
  { label: "Pre-treatment", type: "Pre-treatment" },
];

export default function TabsBarFacelift({
  tabs,
  activeTabId,
  setActiveTabId,
  onAddTab,
  onDeleteTab,
}: TabsBarFaceliftProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showDropdown) return;
    const close = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [showDropdown]);

  return (
    <div className="bg-white border-b border-[rgba(0,0,0,0.09)]">
      <div className="flex items-stretch pr-[16px]">
        {tabs.map((tab, i) => {
          const isActive = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className="px-[16px] h-[60px] flex items-center justify-center focus:outline-none"
              style={{
                borderLeft: i === 0 ? "none" : "1px solid rgba(0,0,0,0.085)",
                borderRight: "1px solid rgba(0,0,0,0.085)",
                borderBottom: isActive ? "2px solid #009ACE" : "none",
                marginBottom: isActive ? -1 : 0,
                background: "white",
              }}
            >
              <span
                className="text-[18px] font-medium whitespace-nowrap"
                style={{
                  fontFamily: "Roboto, sans-serif",
                  color: isActive ? "#121212" : "rgba(0,0,0,0.63)",
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Add tab button + dropdown */}
        <div className="relative ml-[8px] self-center" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown((v) => !v)}
            className="w-[36px] h-[36px] flex items-center justify-center rounded-[6px] bg-white hover:bg-[#f0f0f0] transition-colors"
            style={{ border: "2px solid rgba(0,0,0,0.17)" }}
            title="Add scan"
          >
            <Plus size={20} color="#5f6368" />
          </button>

          {showDropdown && (
            <div className="absolute top-[44px] left-0 bg-white rounded-[8px] z-[200] p-[4px] min-w-[200px] shadow-[0_2px_6px_rgba(0,0,0,0.13)]" style={{ border: "1px solid rgba(0,0,0,0.09)" }}>
              {ADD_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  onClick={() => {
                    onAddTab(opt.type);
                    setShowDropdown(false);
                  }}
                  className="w-full h-[52px] flex items-center px-[12px] rounded-[8px] hover:bg-[#f4f4f4] transition-colors text-left"
                >
                  <span
                    className="text-[18px] whitespace-nowrap"
                    style={{ fontFamily: "Roboto, sans-serif", color: "#121212" }}
                  >
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
