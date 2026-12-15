import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { SavedScan } from "../scan-guidance/ScanGuidanceViewer";
import { buildScan, type BuiltScan } from "../scan-guidance/scanThumbnail";

const WIDTH = 360;
const HEIGHT = 300;
const GAP = 12;
const MARGIN = 12;
const CLOSER = 0.66; // an arch is flatter than the sphere the camera is fitted to

interface ScanPreviewProps {
  scan: SavedScan;
  title: React.ReactNode;
  /** The pressed element the preview opens next to */
  anchor: DOMRect;
  onClose: () => void;
}

/** Long-press preview: the 3D scan itself, turning slowly. Drag inside to rotate it; press anywhere else to close. */
export default function ScanPreview({ scan, title, anchor, onClose }: ScanPreviewProps) {
  const [built, setBuilt] = useState<BuiltScan | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    let current = true;
    let made: BuiltScan | null = null;
    setBuilt(null);
    buildScan(scan).then((result) => {
      if (!current) { result.dispose(); return; }
      made = result;
      setBuilt(result);
    }).catch(() => { if (current) closeRef.current(); });
    return () => { current = false; made?.dispose(); };
  }, [scan]);

  // Below the pressed scan, or above it when there is no room
  const fitsBelow = anchor.bottom + GAP + HEIGHT + MARGIN <= window.innerHeight;
  const top = fitsBelow ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - GAP - HEIGHT);
  const left = Math.min(
    Math.max(MARGIN, anchor.left + anchor.width / 2 - WIDTH / 2),
    Math.max(MARGIN, window.innerWidth - WIDTH - MARGIN)
  );

  return createPortal(
    <div className="fixed inset-0" style={{ zIndex: 100002 }} onPointerDown={(e) => { e.stopPropagation(); onClose(); }}>
      <div
        role="dialog"
        aria-label="Scan preview"
        onPointerDown={(e) => { e.stopPropagation(); setAutoRotate(false); }}
        className="absolute flex flex-col overflow-hidden bg-white rounded-[12px] shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
        style={{ top, left, width: WIDTH, maxWidth: `calc(100vw - ${MARGIN * 2}px)`, height: HEIGHT, fontFamily: "Roboto, sans-serif", color: "#121212" }}
      >
        <div className="shrink-0 h-[44px] px-[16px] flex items-center gap-[8px] text-[16px]" style={{ fontWeight: 500 }}>{title}</div>
        <div className="flex-1 min-h-0 bg-[#f4f4f4]" style={{ touchAction: "none" }}>
          {built && (
            <Canvas camera={{ position: built.cameraPosition.map((v) => v * CLOSER) as [number, number, number], fov: 40, near: 0.01, far: 100 }} gl={{ antialias: true, alpha: true }} dpr={[1, 2]}>
              <ambientLight intensity={1.4} />
              <directionalLight position={[3, 5, 6]} intensity={1.6} />
              <primitive object={built.root} dispose={null} />
              <OrbitControls enablePan={false} autoRotate={autoRotate} autoRotateSpeed={2.5} minDistance={0.8} maxDistance={10} />
            </Canvas>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
