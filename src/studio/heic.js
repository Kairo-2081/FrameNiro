// iPhone photos. The browser engine can't read HEIC, so libheif does it here, inside the page's own sandbox and only when one turns up.
const KINDS = /^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/, text = (b, at, n) => String.fromCharCode(...b.subarray(at, at + n));
/** Reads the first bytes, because the name can be wrong. AVIF looks similar but opens by itself. */
export function isHeic(b) { if (b.length < 16 || text(b, 4, 4) !== "ftyp") return false; const brand = text(b, 8, 4), size = Math.min(64, new DataView(b.buffer, b.byteOffset).getUint32(0), b.length), all = [brand]; for (let i = 16; i + 4 <= size; i += 4) all.push(text(b, i, 4)); return KINDS.test(brand) && !all.includes("avif"); }
let lib;
/** Opens any photo as a bitmap, the right way up. */
export async function openPhoto(file) {
  const b = new Uint8Array(await file.slice(0, 64).arrayBuffer()); if (!isHeic(b)) return createImageBitmap(file, { imageOrientation: "from-image" });
  lib ||= import("/assets/heic/libheif.mjs").then((m) => m.default()); const h = await lib, bytes = new Uint8Array(await file.arrayBuffer()), images = new h.HeifDecoder().decode(bytes); if (!images?.length) throw new Error("unreadable"); const main = images.find((i) => i.is_primary?.()) || images[0];
  try {
    const width = main.get_width(), height = main.get_height(); if (!(width > 0 && height > 0 && width * height < 2e8)) throw new Error("unreadable");
    const wide = new TextDecoder("latin1").decode(bytes.subarray(0, 65536)).replaceAll("\0", "").includes("Display P3"), data = new ImageData(width, height, { colorSpace: wide ? "display-p3" : "srgb" }); // iPhones use a wider range of colours
    await new Promise((ok, no) => main.display(data, (d) => (d ? ok() : no(new Error("unreadable"))))); const c = new OffscreenCanvas(width, height); c.getContext("2d").putImageData(data, 0, 0); return c.transferToImageBitmap();
  } finally { for (const i of images) i.free?.(); }
}
