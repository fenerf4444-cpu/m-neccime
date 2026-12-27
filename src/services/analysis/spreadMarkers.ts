/** Moves markers that would cover each other apart along a ring, keeping their order. */
export function spreadMarkers(longitudes: number[], gap: number): number[] {
  if (longitudes.length === 0) return [];
  const order = longitudes.map((longitude, i) => ({ i, at: longitude })).sort((a, b) => a.at - b.at);
  // Opened at its widest gap the ring is a line, so a pushed marker can never slip past its neighbour.
  let start = 0;
  let widest = -1;
  order.forEach((marker, k) => {
    const before = k === 0 ? order.at(-1)!.at - 360 : order[k - 1].at;
    if (marker.at - before > widest) [start, widest] = [k, marker.at - before];
  });
  const line = [...order.slice(start), ...order.slice(0, start).map((m) => ({ ...m, at: m.at + 360 }))];
  for (let round = 0; round < 200; round++) {
    for (let k = 1; k < line.length; k++) {
      const missing = gap - (line[k].at - line[k - 1].at);
      if (missing <= 0) continue;
      line[k - 1].at -= missing / 2;
      line[k].at += missing / 2;
    }
  }
  return line.sort((a, b) => a.i - b.i).map((m) => (m.at + 360) % 360);
}
