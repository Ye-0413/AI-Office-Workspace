/* The quiet form exists only when the visible cast is empty. Rows have one
   optical radius, shared by main sessions. Keep the labels in screen pixels. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OfficeJarvisLayout = factory();
})(globalThis, function () {
  'use strict';
  function layout(width, height, count) {
    const margin = Math.min(44, width * .036);
    const area = width - 2 * margin;
    const caption = count > 6 ? 43 : 56;
    const maxColumns = Math.max(1, Math.floor(area / 132));
    const capacity = maxColumns * Math.max(1, Math.floor(height / 103));
    const n = Math.max(1, Math.min(capacity, count));
    let best = -Infinity, cols = 1, radius = 0;
    for (let c = 1; c <= Math.min(n, maxColumns); c++) {
      const rows = Math.ceil(n / c);
      const r = Math.min(area / c * .421, (height / rows - caption) * .409);
      const score = r * (1 - .032 * (c * rows - n) / n);
      if (score > best) { best = score; cols = c; radius = Math.max(1, r); }
    }
    const rows = Math.ceil(n / cols);
    const rowHeight = height / rows, pitch = Math.min(area / cols, Math.max(150, radius * 3.06));
    const slots = Array.from({length:n}, (_, i) => {
      const row = Math.floor(i / cols), used = Math.min(cols, n - row * cols);
      return { x: width / 2 + (i % cols - (used - 1) / 2) * pitch,
        y: (row + .5) * rowHeight - caption / 2, r: radius,
        width: pitch - 5, height: rowHeight - 4 };
    });
    return { slots, capacity, columns:cols };
  }
  function fingerprint(id) {
    let hash = 2166136261;
    for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
    // Spread IDs that differ only in their last digit around the full turn.
    hash = Math.imul(hash ^ hash >>> 16, 0x7feb352d);
    hash = Math.imul(hash ^ hash >>> 15, 0x846ca68b);
    hash ^= hash >>> 16;
    return (hash >>> 0) / 4294967296;
  }
  // Preserve identity and location on heartbeats, including a reordered
  // provider feed. Only bring a higher-priority session onto a full display.
  function arrange(previous, items, capacity) {
    const ranks = new Map(previous.map((id,i) => [id,i]));
    const order = (a,b) => (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity);
    const sorted = items.slice();
    if (sorted.length > capacity) sorted.sort((a,b) => b.priority - a.priority || order(a,b));
    return sorted.slice(0, capacity).sort(order);
  }
  return Object.freeze({layout, fingerprint, arrange});
});
