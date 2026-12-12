// Pure rules that the browser and the backend must agree on.
// A real backend re-implements these in its own language; the browser copy only decides what to show.
export const SLOT_STEP = 30;

export const fmtMin = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Open pieces of a window = its blocks minus its bookings (>= one step long)
export const freeSegments = (w) => {
  const segs = [];
  w.blocks.forEach(([s, e]) => {
    let cur = s;
    w.bookings.filter((b) => b.start < e && b.end > s).sort((a, b) => a.start - b.start).forEach((b) => {
      if (b.start - cur >= SLOT_STEP) segs.push([cur, b.start]);
      cur = Math.max(cur, b.end);
    });
    if (e - cur >= SLOT_STEP) segs.push([cur, e]);
  });
  return segs;
};
