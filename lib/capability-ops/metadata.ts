// In-browser metadata reader and stripper for AI Label Remover.
//
// Two capabilities share this runner:
//   strip-labels — reads every metadata block, removes them, returns the
//                  cleaned file (pixels untouched).
//   c2pa-scan    — the same reader, report only; nothing is modified.
//
// Formats:
//   JPEG  — segment walk. Metadata lives in APPn markers: APP0 JFIF (kept,
//           it is required for baseline display), APP1 (EXIF and/or XMP,
//           including XMP wrapped for the C2PA "urn:gnu:jumbf" store),
//           APP2 ICC/FlashPix, APP11 (C2PA JUMBF), APP13 (IPTC Adobe),
//           COM (comments). The strip keeps everything between SOI and
//           SOS except those segments, so the entropy-coded data (the
//           pixels) is copied verbatim.
//   PNG   — chunk walk. Critical chunks (IHDR, PLTE, IDAT, IEND, and the
//           tRNS/gIFg that decoders may need) are kept; every ancillary
//           chunk carrying metadata is dropped: eXIf, tEXt, zTXt, iTXt,
//           plus known stray others (tIME, hIST, sPLT are metadata-ish and
//           carry no pixels — dropped; iCCP is colour, kept). Non-critical
//           chunks we do not recognise are dropped as well, which is what
//           a strict stripper does; the decoded pixels are unaffected.
//   WebP  — RIFF walk. VP8/VP8L/VP8X and ALPH carry the pixels; the
//           metadata chunks EXIF, XMP( space) and ICCP are dropped.
//
// Nothing here uploads, fetches or stores: the input File is read with
// arrayBuffer() and rebuilt from Uint8Arrays in memory.

import type { CapabilityResult, CapabilityRunContext, CapabilityValue, Dataset } from "../capability-runtime";

type Block = {
  id: string;          // short label, e.g. "C2PA (JUMBF)"
  where: string;       // where it sat, e.g. "APP11 segment"
  bytes: number;
  meaning: string;     // plain-language meaning
  removed: boolean;    // strip mode: was it removed
};

// ---------- JPEG ----------

const JPEG_MEANINGS: Record<string, string> = {
  "APP1 EXIF": "Camera or generator details: device model, capture or generation date, orientation, thumbnails and GPS where present.",
  "APP1 XMP": "Adobe's XMP sidecar inside the file: creator, edit history, generation prompts and tool names.",
  "APP1 XMP (C2PA)": "XMP that points at a C2PA Content Credentials store — the block platforms read as an AI label.",
  "APP11 JUMBF": "C2PA Content Credentials (JUMBF): signed claims about how the image was made, the AI label itself.",
  "APP13 IPTC": "IPTC photo metadata: captions, credits, keywords written by editors and generators.",
  "APP2 ICC": "ICC colour profile. Kept: it carries colour, not provenance.",
  "COM": "A free-text comment segment, often the generator's name or prompt.",
};

function readJpeg(data: Uint8Array, strip: boolean): { blocks: Block[]; out: Uint8Array | null; error?: string } {
  if (data[0] !== 0xff || data[1] !== 0xd8) return { blocks: [], out: null, error: "This file is not a valid JPEG image." };
  const blocks: Block[] = [];
  const out: number[][] = [[0xff, 0xd8]];
  let at = 2;
  while (at + 4 <= data.length) {
    if (data[at] !== 0xff) return { blocks, out: null, error: "This JPEG is malformed part-way through; it could not be walked safely." };
    const marker = data[at + 1];
    if (marker === 0xd9) { out.push(Array.from(data.subarray(at))); at = data.length; break; } // EOI: copy the tail
    if (marker === 0xda) { out.push(Array.from(data.subarray(at))); at = data.length; break; } // SOS: entropy data follows verbatim
    const size = (data[at + 2] << 8) | data[at + 3];
    const segEnd = at + 2 + size;
    if (segEnd > data.length) return { blocks, out: null, error: "This JPEG is truncated; it could not be walked safely." };
    const body = data.subarray(at + 4, segEnd);
    let keep = true;
    let id = "";
    let where = "";
    if (marker === 0xe1) { // APP1: EXIF / XMP / XMP+C2PA pointer
      if (body.length >= 6 && body[0] === 0x45 && body[1] === 0x78 && body[2] === 0x69 && body[3] === 0x66) { // "Exif\0\0"
        id = "APP1 EXIF"; where = "APP1 segment (Exif)"; keep = false;
        // A single APP1 can carry EXIF with an embedded XMP; report what the header names.
      } else if (hasAscii(body, "http://ns.adobe.com/xap/")) {
        const c2pa = hasAscii(body, "urn:gnu:jumbf") || hasAscii(body, "jumbf");
        id = c2pa ? "APP1 XMP (C2PA)" : "APP1 XMP"; where = "APP1 segment (XMP)"; keep = false;
      } else { id = "APP1 (unknown)"; where = "APP1 segment"; keep = false; }
    } else if (marker === 0xeb) { // APP11: C2PA JUMBF
      id = "APP11 JUMBF"; where = "APP11 segment"; keep = false;
    } else if (marker === 0xed) { // APP13: IPTC / Photoshop IRB
      id = "APP13 IPTC"; where = "APP13 segment"; keep = false;
    } else if (marker === 0xe2) { // APP2: ICC or FlashPix; keep ICC (colour)
      id = hasAscii(body, "ICC_PROFILE") ? "APP2 ICC" : "APP2 (FlashPix/other)"; where = "APP2 segment"; keep = hasAscii(body, "ICC_PROFILE");
    } else if (marker === 0xfe) { // COM comment
      id = "COM"; where = "comment segment"; keep = false;
    } else if (marker === 0xe0) { // APP0 JFIF — required by some decoders
      id = "APP0 JFIF"; where = "APP0 segment"; keep = true;
    }
    if (id && where) {
      const meaning = JPEG_MEANINGS[id] ?? (keep ? "Kept: it carries no provenance." : "An auxiliary segment carrying metadata.");
      blocks.push({ id, where, bytes: size, meaning, removed: !keep });
    }
    if (strip) {
      if (keep) out.push(Array.from(data.subarray(at, segEnd)));
    }
    at = segEnd;
  }
  if (at < data.length && !out.some((chunk) => chunk.length && chunk[chunk.length - 1] === 0xd9)) {
    out.push(Array.from(data.subarray(at)));
  }
  const flat = strip ? concat(out) : null;
  return { blocks, out: flat };
}

function hasAscii(bytes: Uint8Array, needle: string): boolean {
  const target = needle.toLowerCase();
  const limit = Math.min(bytes.length, 4096);
  let window = "";
  const chars: string[] = [];
  for (let i = 0; i < limit; i++) {
    const c = bytes[i];
    chars.push(c >= 32 && c < 127 ? String.fromCharCode(c) : "\u0000");
    if (chars.length > target.length) chars.shift();
    if (chars.join("").toLowerCase() === target) return true;
  }
  return false;
}

function concat(parts: number[][]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

// ---------- PNG ----------

const PNG_META_CHUNKS = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME", "hIST", "sPLT", "pHYs", "fractal"]);
const PNG_CHUNK_MEANINGS: Record<string, string> = {
  "eXIf": "EXIF block: device or generator details, dates, GPS where present.",
  "tEXt": "Uncompressed text chunks: title, author, description — often the generator's own note.",
  "zTXt": "Compressed text chunks: the same text fields, zlib-compressed.",
  "iTXt": "International text chunks: XMP sidecars and C2PA pointers live here.",
  "tIME": "Last-modification timestamp.",
  "hIST": "Palette histogram.",
  "sPLT": "Suggested palette.",
  "pHYs": "Physical pixel dimensions.",
};
const PNG_KEEP = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gIFg", "gIFx", "iCCP", "sRGB", "gAMA", "cHRM", "sBIT", "bKGD", "acTL", "fcTL", "fdAT"]);

function readPng(data: Uint8Array, strip: boolean): { blocks: Block[]; out: Uint8Array | null; error?: string } {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (data[i] !== sig[i]) return { blocks: [], out: null, error: "This file is not a valid PNG image." };
  const blocks: Block[] = [];
  const parts: Uint8Array[] = [data.subarray(0, 8)];
  let at = 8;
  let idatSeen = false;
  while (at + 8 <= data.length) {
    const size = (data[at] << 24 | data[at + 1] << 16 | data[at + 2] << 8 | data[at + 3]) >>> 0;
    const type = String.fromCharCode(data[at + 4], data[at + 5], data[at + 6], data[at + 7]);
    const end = at + 12 + size;
    if (end > data.length) return { blocks, out: null, error: "This PNG is truncated; it could not be walked safely." };
    const chunk = data.subarray(at, end);
    if (PNG_META_CHUNKS.has(type)) {
      blocks.push({
        id: type, where: `${type} chunk`, bytes: size,
        meaning: PNG_CHUNK_MEANINGS[type] ?? "Ancillary metadata chunk.", removed: true,
      });
    } else if (type === "IDAT" && !idatSeen) {
      blocks.push({ id: "IDAT", where: "IDAT chunks", bytes: 0, meaning: "The pixel data itself — copied unchanged.", removed: false });
      idatSeen = true;
    } else if (!PNG_KEEP.has(type)) {
      blocks.push({ id: type, where: `${type} chunk`, bytes: size, meaning: "An unrecognised ancillary chunk; carries no pixels.", removed: true });
    }
    if (!strip || PNG_KEEP.has(type) || type === "IDAT") parts.push(chunk);
    at = end;
  }
  return { blocks, out: strip ? concatBytes(parts) : null };
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

// ---------- WebP ----------

function readWebp(data: Uint8Array, strip: boolean): { blocks: Block[]; out: Uint8Array | null; error?: string } {
  const ascii = (off: number, len: number) => String.fromCharCode(...data.subarray(off, off + len));
  if (data.length < 16 || ascii(0, 4) !== "RIFF" || ascii(8, 4) !== "WEBP") return { blocks: [], out: null, error: "This file is not a valid WebP image." };
  const blocks: Block[] = [];
  const parts: Uint8Array[] = [data.subarray(0, 12)];
  let riffSize = 4;
  let at = 12;
  const pixels = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANMF", "ANIM", "ALPH"]);
  while (at + 8 <= data.length) {
    const tag = ascii(at, 4);
    const size = (data[at + 4] | data[at + 5] << 8 | data[at + 6] << 16 | data[at + 7] << 24) >>> 0;
    const padded = size + (size % 2);
    const end = at + 8 + padded;
    if (end > data.length) return { blocks, out: null, error: "This WebP is truncated; it could not be walked safely." };
    const chunk = data.subarray(at, end);
    if (tag === "EXIF") {
      blocks.push({ id: "EXIF", where: "EXIF chunk", bytes: size, meaning: "EXIF block: device or generator details, dates, GPS where present.", removed: true });
    } else if (tag === "XMP " || tag === "XMP") {
      const c2pa = hasAscii(data.subarray(at + 8, end), "jumbf");
      blocks.push({ id: c2pa ? "XMP (C2PA)" : "XMP", where: "XMP chunk", bytes: size, meaning: c2pa ? "XMP sidecar that points at a C2PA Content Credentials store — the AI label." : "XMP sidecar: creator, edit history, generation prompts and tool names.", removed: true });
    } else if (tag === "ICCP") {
      blocks.push({ id: "ICCP", where: "ICCP chunk", bytes: size, meaning: "ICC colour profile. Kept: it carries colour, not provenance.", removed: false });
    } else if (!pixels.has(tag)) {
      blocks.push({ id: tag.trim() || "unknown", where: "unknown chunk", bytes: size, meaning: "An unrecognised chunk; carries no pixels.", removed: true });
    }
    if (!strip || pixels.has(tag) || tag === "ICCP") { parts.push(chunk); riffSize += chunk.length; }
    at = end;
  }
  if (!strip) return { blocks, out: null };
  const header = new Uint8Array(12);
  header.set(new Uint8Array([0x52, 0x49, 0x46, 0x46])); // RIFF
  const view = new DataView(header.buffer);
  view.setUint32(4, riffSize, true);
  header.set(new Uint8Array([0x57, 0x45, 0x42, 0x50]), 8); // WEBP
  parts[0] = header;
  return { blocks, out: concatBytes(parts) };
}

// ---------- runner ----------

function dataset(blocks: Block[], mode: "strip" | "inspect"): Dataset & { total: number } {
  const columns = mode === "strip" ? ["Metadata block", "Where it sat", "Size", "What it carries", "Outcome"] : ["Metadata block", "Where it sat", "Size", "What it carries"];
  const rows = blocks
    .filter((block) => block.id !== "IDAT")
    .map((block) => ({
      cells: mode === "strip"
        ? [block.id, block.where, formatSize(block.bytes), block.meaning, block.removed ? "Removed" : "Kept"]
        : [block.id, block.where, formatSize(block.bytes), block.meaning],
    }));
  if (mode === "strip") {
    const pixels = blocks.find((block) => block.id === "IDAT");
    if (pixels) rows.unshift({ cells: [pixels.id, pixels.where, "—", pixels.meaning, "Kept"] });
  }
  return { columns, rows, total: rows.length };
}

function formatSize(bytes: number): string {
  if (bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sniff(data: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (data[0] === 0xff && data[1] === 0xd8) return "jpeg";
  if (data[0] === 0x89 && data[1] === 0x50) return "png";
  if (data.length > 12 && data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50) return "webp";
  return null;
}

export async function run(values: Record<string, CapabilityValue>, context: CapabilityRunContext): Promise<CapabilityResult> {
  const inspectOnly = context.params.inspectOnly === true || context.params.mode === "inspect";
  const file = values.file;
  if (!(file instanceof File) || file.size === 0) {
    return { status: "empty", message: "Choose an image first." };
  }
  const maxBytes = Number(context.params.maxInputBytes ?? 26214400);
  if (file.size > maxBytes) {
    return { status: "error", message: `That file is over the ${Math.round(maxBytes / (1024 * 1024))} MB this tool reads.` };
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(data);
  if (!kind) {
    return { status: "error", message: String(context.params.rejectMessage ?? "This file type can't be read in your browser. Try a JPG, PNG or WebP image.") };
  }
  let walked: { blocks: Block[]; out: Uint8Array | null; error?: string };
  try {
    walked = kind === "jpeg" ? readJpeg(data, !inspectOnly) : kind === "png" ? readPng(data, !inspectOnly) : readWebp(data, !inspectOnly);
  } catch {
    return { status: "error", message: "The file could not be walked safely; nothing was changed." };
  }
  if (walked.error) return { status: "error", message: walked.error };

  const mode = inspectOnly ? "inspect" : "strip";
  const table = dataset(walked.blocks, mode === "inspect" ? "inspect" : "strip");
  const removedCount = walked.blocks.filter((block) => block.removed).length;
  const removedBytes = walked.blocks.filter((block) => block.removed).reduce((sum, block) => sum + block.bytes, 0);
  const diagnostics = [
    { label: "File", value: file.name },
    { label: "Format", value: kind.toUpperCase() },
    { label: "Metadata blocks found", value: String(walked.blocks.filter((b) => b.id !== "IDAT").length) },
    ...(inspectOnly ? [] : [
      { label: "Blocks removed", value: String(removedCount) },
      { label: "Metadata bytes dropped", value: formatSize(removedBytes) },
    ]),
  ];

  if (inspectOnly) {
    return {
      status: "success",
      message: removedCount === 0 && walked.blocks.filter((b) => b.id !== "IDAT").length === 0
        ? "No C2PA, EXIF, XMP or IPTC metadata was found in this file."
        : `${walked.blocks.filter((b) => b.id !== "IDAT").length} metadata block${walked.blocks.filter((b) => b.id !== "IDAT").length === 1 ? "" : "s"} found. The file was not changed.`,
      detail: "Read-only check: nothing was modified or produced.",
      diagnostics,
      table,
    };
  }

  if (!walked.out || walked.out.length >= data.length && removedBytes === 0) {
    // Nothing to remove: hand back the original bytes unchanged, renamed.
    const blob = new Blob([data], { type: file.type || "application/octet-stream" });
    const cleanName = file.name.replace(/\.[^.]+$/, "") + "-cleaned" + (file.name.match(/\.[^.]+$/)?.[0] ?? "");
    return {
      status: "success",
      message: "No metadata blocks were found — the file is already clean, so it was handed back unchanged.",
      diagnostics,
      table,
      file: { url: URL.createObjectURL(blob), name: cleanName, bytes: data.length, mimeType: blob.type },
    };
  }
  const outType = kind === "jpeg" ? "image/jpeg" : kind === "png" ? "image/png" : "image/webp";
  const ext = kind === "jpeg" ? ".jpg" : kind === "png" ? ".png" : ".webp";
  const blob = new Blob([walked.out as BlobPart], { type: outType });
  return {
    status: "success",
    message: `${removedCount} metadata block${removedCount === 1 ? "" : "s"} removed. The pixels are untouched.`,
    detail: `Same image, ${formatSize(walked.out.length)} (was ${formatSize(data.length)}).`,
    diagnostics,
    table,
    file: { url: URL.createObjectURL(blob), name: file.name.replace(/\.[^.]+$/, "") + "-cleaned" + ext, bytes: walked.out.length, mimeType: outType },
  };
}
