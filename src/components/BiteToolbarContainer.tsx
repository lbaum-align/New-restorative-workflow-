import BiteToolbar from "../imports/BiteToolbar";
import CentricIcon from "../imports/CentricIcon";
import RightLateralIcon from "../imports/RightLateralIcon";
import LeftLateralIcon from "../imports/LeftLateralIcon";
import ProtrusiveIcon from "../imports/ProtrusiveIcon";
import RetrusiveIcon from "../imports/RetrusiveIcon";

/** Bite icon by option name — shared by the bite toolbar and the facelift "Additional Bite" menu. */
export function getBiteIcon(option: string, sizeClass = "w-[42px] h-[42px]") {
  switch (option) {
    case "Centric":
    case "Additional centric":
      return <div className={sizeClass}><CentricIcon /></div>;
    case "Right lateral":
      return <div className={sizeClass}><RightLateralIcon /></div>;
    case "Left lateral":
      return <div className={sizeClass}><LeftLateralIcon /></div>;
    case "Protrusive":
      return <div className={sizeClass}><ProtrusiveIcon /></div>;
    case "Retrusive":
      return <div className={sizeClass}><RetrusiveIcon /></div>;
    default:
      return (
        <svg width="42" height="42" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="8" stroke="currentColor" strokeWidth="2" fill="none"/>
        </svg>
      );
  }
}

interface BiteToolbarContainerProps {
  selectedBiteOptions: string[];
  activeBite?: string;
  onBiteClick?: (bite: string) => void;
  onBiteToggle?: (bite: string) => void;
  /** Smaller buttons and icons (facelift) */
  compact?: boolean;
}

export function BiteToolbarContainer({
  selectedBiteOptions,
  activeBite,
  onBiteClick,
  onBiteToggle,
  compact = false
}: BiteToolbarContainerProps) {
  // Build bite options to display: only selected bites (Centric Occlusion is now a regular selectable option)
  const displayBiteOptions = selectedBiteOptions.map(bite => ({
    key: bite,
    label: bite,
    alwaysOn: false
  }));

  const handleBiteClick = (bite: string) => {
    // Just switch to the clicked bite without removing it
    onBiteClick?.(bite);
  };

  return (
    <div className={`bg-white rounded-[8px] w-fit flex items-center relative z-[100] ${compact ? 'p-1 gap-1' : 'p-2 gap-2'}`}>
      <div className={`flex items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        {displayBiteOptions.map((bite) => {
          const isActive = activeBite === bite.key;
          const icon = getBiteIcon(bite.key);

          return (
            <div
              key={bite.key}
              className={`flex flex-col items-center justify-center ${compact ? '' : 'px-2 py-1'}`}
            >
              <button
                onClick={() => handleBiteClick(bite.key)}
                className={`${compact ? 'w-[48px] h-[48px] rounded-[8px]' : 'w-[60px] h-[60px] rounded-[10px]'} flex items-center justify-center transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#dff5fc] border border-[#00adef]'
                    : 'bg-white hover:bg-gray-50'
                }`}
                style={{ fontFamily: "'Roboto', sans-serif" }}
                title={bite.label}
              >
                <div className={`w-full h-full flex items-center justify-center pointer-events-none ${compact ? '' : 'scale-[1.33]'}`}>
                  {icon}
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}