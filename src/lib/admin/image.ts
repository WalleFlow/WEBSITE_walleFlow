/**
 * Upload validation for the media library (docs/06): raster images only, detected by
 * their magic bytes (never by name or declared type), at most 5 MB. SVG is never
 * accepted. Also reads width/height from the header when possible.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const allowedImageMimes = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'] as const;
export type ImageMime = (typeof allowedImageMimes)[number];

export const extensionForMime: Record<ImageMime, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export interface DetectedImage {
  mime: ImageMime;
  width: number | null;
  height: number | null;
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  for (let i = start; i < start + length && i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i] ?? 0);
  }
  return out;
}

function u16be(b: Uint8Array, i: number): number {
  return ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
}
function u32be(b: Uint8Array, i: number): number {
  return (((b[i] ?? 0) << 24) >>> 0) + ((b[i + 1] ?? 0) << 16) + ((b[i + 2] ?? 0) << 8) + (b[i + 3] ?? 0);
}
function u24le(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8) | ((b[i + 2] ?? 0) << 16);
}
function u16le(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
}

function positive(n: number): number | null {
  return Number.isFinite(n) && n > 0 && n < 100_000 ? n : null;
}

function pngSize(b: Uint8Array): [number | null, number | null] {
  if (ascii(b, 12, 4) !== 'IHDR') return [null, null];
  return [positive(u32be(b, 16)), positive(u32be(b, 20))];
}

function jpegSize(b: Uint8Array): [number | null, number | null] {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = b[i + 1] ?? 0;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const length = u16be(b, i + 2);
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) return [positive(u16be(b, i + 7)), positive(u16be(b, i + 5))];
    if (length < 2) break;
    i += 2 + length;
  }
  return [null, null];
}

function webpSize(b: Uint8Array): [number | null, number | null] {
  const chunk = ascii(b, 12, 4);
  if (chunk === 'VP8X') return [positive(u24le(b, 24) + 1), positive(u24le(b, 27) + 1)];
  if (chunk === 'VP8 ') return [positive(u16le(b, 26) & 0x3fff), positive(u16le(b, 28) & 0x3fff)];
  if (chunk === 'VP8L') {
    const bits = (b[21] ?? 0) | ((b[22] ?? 0) << 8) | ((b[23] ?? 0) << 16) | ((b[24] ?? 0) << 24);
    return [positive((bits & 0x3fff) + 1), positive(((bits >> 14) & 0x3fff) + 1)];
  }
  return [null, null];
}

function avifSize(b: Uint8Array): [number | null, number | null] {
  // The `ispe` property box: size(4) 'ispe' version/flags(4) width(4) height(4).
  const limit = Math.min(b.length - 15, 64 * 1024);
  for (let i = 4; i < limit; i += 1) {
    if (b[i] === 0x69 && ascii(b, i, 4) === 'ispe') {
      return [positive(u32be(b, i + 8)), positive(u32be(b, i + 12))];
    }
  }
  return [null, null];
}

/** Detects PNG, JPEG, WebP or AVIF from the first bytes; `null` for anything else. */
export function detectImage(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length < 16) return null;
  if (
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 3) === 'PNG' &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    const [width, height] = pngSize(bytes);
    return { mime: 'image/png', width, height };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    const [width, height] = jpegSize(bytes);
    return { mime: 'image/jpeg', width, height };
  }
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    const [width, height] = webpSize(bytes);
    return { mime: 'image/webp', width, height };
  }
  if (ascii(bytes, 4, 4) === 'ftyp') {
    const brands = ascii(bytes, 8, Math.min(u32be(bytes, 0), 64) - 8);
    if (/avi[fs]/.test(brands)) {
      const [width, height] = avifSize(bytes);
      return { mime: 'image/avif', width, height };
    }
  }
  return null;
}

export type UploadRejection = 'empty' | 'too_large' | 'not_image' | 'type_mismatch';

export type UploadCheck = { ok: true; image: DetectedImage } | { ok: false; reason: UploadRejection };

/**
 * Full check of an uploaded object. `expectedMime` is the type the upload slot was issued
 * for (it fixes the stored extension); the real bytes must match it.
 */
export function validateImageUpload(bytes: Uint8Array, expectedMime?: string): UploadCheck {
  if (bytes.length === 0) return { ok: false, reason: 'empty' };
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, reason: 'too_large' };
  const image = detectImage(bytes);
  if (!image) return { ok: false, reason: 'not_image' };
  if (expectedMime && expectedMime !== image.mime) return { ok: false, reason: 'type_mismatch' };
  return { ok: true, image };
}
