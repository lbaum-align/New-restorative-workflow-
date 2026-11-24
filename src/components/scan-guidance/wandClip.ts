/**
 * The wand and its arrows are drawn into fixed canvases on <body> (so CSS 3D transforms can't affect them).
 * That lets them paint over the app's header and tabs. This clips such a canvas to the 3D viewer area — the
 * element marked data-wand-clip inside GhostWandOverlay — so nothing shows outside it.
 */
export function clipToViewer(canvas: HTMLCanvasElement, wandEl: HTMLElement, width: number, height: number): void {
  const area = wandEl.closest<HTMLElement>('[data-wand-clip]');
  if (!area) { canvas.style.clipPath = ''; return; }
  const a = area.getBoundingClientRect();
  const left = parseFloat(canvas.style.left) || 0;
  const top = parseFloat(canvas.style.top) || 0;
  const inset = (v: number) => Math.max(0, Math.round(v * 10) / 10);
  canvas.style.clipPath =
    `inset(${inset(a.top - top)}px ${inset(left + width - a.right)}px ${inset(top + height - a.bottom)}px ${inset(a.left - left)}px)`;
}
