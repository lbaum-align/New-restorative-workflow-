import { useEffect, useState } from 'react';

// Dev flags set by the element picker's "Wand" panel (src/dev/element-picker.ts) as data attributes on <html>.
//   data-wand-3d="on"      → draw the wand as real 3D geometry instead of the flat SVG (tilt3d / rock3d modes)
//   data-wand-arrows="off" → hide the guidance arrows
//   data-wand-flip="flip" → mirror the wand vertically (scan window at the top instead of the bottom)
//   data-wand-force="on"  → keep animating (and showing arrows) even when guidance is off, to test every animation
export interface WandFlags { wand3d: boolean; arrows: boolean; force: boolean; flip: boolean }

function read(): WandFlags {
  const d = document.documentElement.dataset;
  return { wand3d: d.wand3d === 'on', arrows: d.wandArrows !== 'off', force: d.wandForce === 'on', flip: d.wandFlip === 'flip' };
}

export function useWandFlags(): WandFlags {
  const [flags, setFlags] = useState<WandFlags>(read);
  useEffect(() => {
    const update = () => setFlags((prev) => {
      const next = read();
      return prev.wand3d === next.wand3d && prev.arrows === next.arrows && prev.force === next.force && prev.flip === next.flip ? prev : next;
    });
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-wand-3d', 'data-wand-arrows', 'data-wand-force', 'data-wand-flip'] });
    update();
    return () => mo.disconnect();
  }, []);
  return flags;
}
