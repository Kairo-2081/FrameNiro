// Liquid glass: the picture behind a panel bends at its rounded edge, the way a thick lens bends light.
// Each panel size gets one displacement map, reused by every panel of that size.
const NS = "http://www.w3.org/2000/svg", made = new Map(); let defs;

/** Red holds sideways bend and green holds vertical bend; 128 means none. */
export function lensMap(w, h, r, bezel) {
  const d = new Uint8ClampedArray(w * h * 4), hx = w / 2, hy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - hx, py = y + .5 - hy, qx = Math.abs(px) - (hx - r), qy = Math.abs(py) - (hy - r), k = (y * w + x) * 4;
    let nx = 0, ny = 0, inside; // distance to the edge, and which way is out
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; inside = r - l; nx = (qx / l) * Math.sign(px); ny = (qy / l) * Math.sign(py); } else if (qx > qy) { inside = r - qx; nx = Math.sign(px); } else { inside = r - qy; ny = Math.sign(py); }
    const t = Math.min(1, Math.max(0, inside / bezel)), slope = (1 - t) ** 1.8; // steep at the rim, flat in the middle
    d[k] = 128 - nx * slope * 127; d[k + 1] = 128 - ny * slope * 127; d[k + 2] = 128; d[k + 3] = 255;
  }
  return d;
}
export function glassFilter(w, h, u) {
  w = Math.round(w); h = Math.round(h); const key = `${w}x${h}x${u.toFixed(2)}`; if (made.has(key)) return made.get(key); if (w < 8 || h < 8) return null;
  if (!defs) { const s = document.createElementNS(NS, "svg"); s.style.cssText = "position:absolute;width:0;height:0"; s.append((defs = document.createElementNS(NS, "defs"))); document.body.append(s); }
  const c = document.createElement("canvas"); c.width = w; c.height = h; const r = Math.min(u * 3.1, h / 2); c.getContext("2d").putImageData(new ImageData(lensMap(w, h, r, Math.max(4, u * 3.4)), w, h), 0, 0);
  const id = `lens${made.size}`, f = document.createElementNS(NS, "filter"); for (const [k, v] of Object.entries({ id, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" })) f.setAttribute(k, v);
  f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="lens" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="lens" scale="${(u * 9).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/>`;
  defs.append(f); made.set(key, id); return id;
}
