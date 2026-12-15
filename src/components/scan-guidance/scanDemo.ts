// The scan-guidance demo, played live in the scan viewer (T+ panel → Demo → Play).
// Same story as the scan-guidance video: scan along the arch, then the wand stops to show
// Tilt, Rock and Closer, and the user repeats each move so the missing parts fill in.
// It uses whatever is set in the app (3D model set, wand look, Feedback scan, Monochrome…).

export type DemoHint = 'tilt' | 'rock' | 'closer';

export interface DemoFrame {
  /** Wand window centre, px from the viewer's centre (on a 1440×673 viewer — scaled to the real size) */
  x: number;
  y: number;
  /** Capturing (as if S were held) */
  scanning: boolean;
  /** The wand stops and shows this move */
  hint: DemoHint | null;
  caption: { title: string; text: string } | null;
}

type Pt = [number, number];
interface Step {
  dur: number;
  /** Wand path for this step; one point = stay there */
  path: Pt[];
  scanning?: boolean;
  hint?: DemoHint;
  caption?: { title: string; text: string };
}

// The arch as seen on the scan page: left molars → front teeth → right molars
const ARCH: Pt[] = [[-300, 130], [-310, 30], [-280, -80], [-210, -180], [-110, -240], [0, -255], [110, -240], [210, -180], [280, -80], [310, 30], [300, 130]];
const SCAN = { title: 'Scan', text: 'The model builds up under the wand' };
const TILT = { title: 'Tilt', text: 'Left and right, for the sides' };
const ROCK = { title: 'Rock', text: 'Up and down, for the front' };
const CLOSER = { title: 'Closer', text: 'Move in, for the details' };

const STEPS: Step[] = [
  { dur: 1.4, path: [[0, 0], ARCH[0]], caption: { title: 'Scan guidance', text: 'The wand shows you how to move' } },
  { dur: 7, path: ARCH, scanning: true, caption: SCAN },
  { dur: 0.8, path: [ARCH[10], [290, 20]] },
  { dur: 4, path: [[290, 20]], hint: 'tilt', caption: TILT },
  { dur: 2.6, path: [[290, 20], [320, 120], [300, -60], [250, -130]], scanning: true, caption: TILT },
  { dur: 0.8, path: [[250, -130], [0, -230]] },
  { dur: 4, path: [[0, -230]], hint: 'rock', caption: ROCK },
  { dur: 2.6, path: [[0, -230], [130, -220], [-130, -220], [-200, -170]], scanning: true, caption: ROCK },
  { dur: 0.8, path: [[-200, -170], [-290, 40]] },
  { dur: 3.2, path: [[-290, 40]], hint: 'closer', caption: CLOSER },
  { dur: 2.4, path: [[-290, 40], [-300, 140], [-280, -60]], scanning: true, caption: CLOSER },
  { dur: 4, path: [...ARCH].reverse(), scanning: true, caption: { title: 'Finish', text: 'One more pass over the whole arch' } },
  { dur: 2, path: [[0, 0]], caption: { title: 'Scan complete', text: '' } },
];

export const DEMO_DURATION = STEPS.reduce((s, st) => s + st.dur, 0);

const ease = (t: number) => t * t * (3 - 2 * t);

/** Point along a polyline at 0–1 of its length */
function along(path: Pt[], t: number): Pt {
  if (path.length === 1) return path[0];
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(d); total += d; }
  let dist = t * total;
  for (let i = 0; i < seg.length; i++) {
    if (dist <= seg[i] || i === seg.length - 1) {
      const f = seg[i] ? Math.min(1, dist / seg[i]) : 1;
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
    }
    dist -= seg[i];
  }
  return path[path.length - 1];
}

/** What happens `t` seconds into the demo; null once it has ended */
export function demoAt(t: number): DemoFrame | null {
  let start = 0;
  for (const st of STEPS) {
    if (t < start + st.dur) {
      const local = (t - start) / st.dur;
      // Scanning passes move at a steady speed; moves between them ease in and out
      const [x, y] = along(st.path, st.scanning ? local : ease(local));
      return { x, y, scanning: !!st.scanning, hint: st.hint ?? null, caption: st.caption ?? null };
    }
    start += st.dur;
  }
  return null;
}
