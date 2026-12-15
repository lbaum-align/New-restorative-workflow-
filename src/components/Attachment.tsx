import { fl } from "./facelift/faceliftStyles";
import iconNoImage from "../assets/facelift/rx/no-image.svg";

interface AttachmentProps {
  onAddFromGallery?: () => void;
  onUploadWithCode?: () => void;
  uiVariant?: "legacy" | "facelift";
}

export default function Attachment({
  onAddFromGallery,
  onUploadWithCode,
  uiVariant = "legacy",
}: AttachmentProps = {}) {
  if (uiVariant === "facelift") {
    return (
      <div
        className="w-full h-[400px] flex flex-col p-[28px] rounded-[16px] overflow-hidden"
        style={{ background: fl.surface, boxShadow: "0px 4px 12px 0px rgba(0,0,0,0.08)", fontFamily: fl.font }}
        data-name="Attachment"
      >
        <p className="font-medium" style={{ fontSize: 24, lineHeight: "36px", color: fl.textPrimary }}>
          Attachments
        </p>
        <div className="flex-1 flex flex-col items-center justify-center gap-[16px] pb-[40px] text-center">
          <img src={iconNoImage} alt="" width={24} height={24} />
          <div className="flex flex-col items-center gap-[11px]">
            <p style={{ fontSize: 18, lineHeight: "28px", color: fl.textSecondary }}>No attachments</p>
            <p style={{ fontSize: 16, lineHeight: "24px", color: fl.textTertiary }}>
              You can share external-related files, including images, videos and X-rays, with your lab.
              <br />
              To upload files use MyiTero.com
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white relative rounded-[8px] w-full h-[580px] flex flex-col" data-name="Attachment">
      {/* Header */}
      <div className="bg-white px-[24px] py-[24px] shrink-0">
        <p
          className="font-['Roboto:Medium',sans-serif] font-medium leading-[30px] text-[24px] text-black"
          style={{ fontVariationSettings: "'wdth' 100" }}
        >
          Attachments
        </p>
      </div>

      {/* Empty State Content - Centered */}
      <div className="flex-1 flex items-center justify-center px-[24px]">
        <div className="flex flex-col items-center gap-[16px]">
          {/* Icon */}
          <div className="bg-[#ededed] rounded-full p-[20px]">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect x="4" y="4" width="24" height="24" rx="2" stroke="#939598" strokeWidth="2" fill="none"/>
              <circle cx="12" cy="12" r="3" fill="#939598"/>
              <path d="M28 20L22 14L10 26H28V20Z" fill="#939598"/>
            </svg>
          </div>

          {/* Text */}
          <div className="flex flex-col items-center gap-[8px]">
            <p
              className="font-['Roboto:Regular',sans-serif] font-normal text-[18px] text-[#3e3d40] leading-[28px] text-center"
              style={{ fontVariationSettings: "'wdth' 100" }}
            >
              No attachments for this case yet.
            </p>
            <p
              className="font-['Roboto:Regular',sans-serif] font-normal text-[14px] text-[#696a6d] leading-[24px] text-center max-w-[400px]"
              style={{ fontVariationSettings: "'wdth' 100" }}
            >
              Go to MyiTero.com to upload photos, scans, X-rays or any other file relevant for the treatment.
            </p>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute border border-[#e0e0e0] border-solid inset-0 pointer-events-none rounded-[8px]"
      />
    </div>
  );
}