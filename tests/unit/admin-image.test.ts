import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { MAX_UPLOAD_BYTES, validateImageUpload } from '@/lib/admin/image';

const enc = (s: string) => Buffer.from(s, 'latin1');
const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
const box = (type: string, payload: Buffer) => Buffer.concat([u32(8 + payload.length), enc(type), payload]);

/** A real 3×2 PNG (IHDR + IDAT + IEND). */
function png(width = 3, height = 2): Uint8Array {
  const chunk = (type: string, data: Buffer) => Buffer.concat([u32(data.length), enc(type), data, u32(0)]);
  const ihdr = Buffer.concat([u32(width), u32(height), Buffer.from([8, 2, 0, 0, 0])]);
  const raw = Buffer.alloc((width * 3 + 1) * height);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Baseline JPEG header with an SOF0 marker for 40×30. */
function jpeg(): Uint8Array {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, ...enc('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const sof0 = Buffer.from([0xff, 0xc0, 0x00, 0x11, 8, 0x00, 30, 0x00, 40, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof0, Buffer.from([0xff, 0xd9])]);
}

/** WebP lossy (VP8 ) header for 64×48. */
function webp(): Uint8Array {
  const vp8 = Buffer.alloc(20);
  vp8.set([0x9d, 0x01, 0x2a], 3);
  vp8.writeUInt16LE(64, 6);
  vp8.writeUInt16LE(48, 8);
  const chunk = Buffer.concat([enc('VP8 '), Buffer.from([20, 0, 0, 0]), vp8]);
  const body = Buffer.concat([enc('WEBP'), chunk]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([enc('RIFF'), size, body]);
}

/** AVIF: ftyp(avif) + meta box carrying an ispe property of 120×80. */
function avif(): Uint8Array {
  const ftyp = box('ftyp', Buffer.concat([enc('avif'), u32(0), enc('mif1'), enc('miaf')]));
  const ispe = box('ispe', Buffer.concat([u32(0), u32(120), u32(80)]));
  const meta = box('meta', Buffer.concat([u32(0), box('iprp', box('ipco', ispe))]));
  return Buffer.concat([ftyp, meta]);
}

describe('image upload validation (magic bytes)', () => {
  it('accepts PNG, JPEG, WebP and AVIF and reads their dimensions', () => {
    expect(validateImageUpload(png(), 'image/png')).toEqual({ ok: true, image: { mime: 'image/png', width: 3, height: 2 } });
    expect(validateImageUpload(jpeg(), 'image/jpeg')).toEqual({ ok: true, image: { mime: 'image/jpeg', width: 40, height: 30 } });
    expect(validateImageUpload(webp(), 'image/webp')).toEqual({ ok: true, image: { mime: 'image/webp', width: 64, height: 48 } });
    expect(validateImageUpload(avif(), 'image/avif')).toEqual({ ok: true, image: { mime: 'image/avif', width: 120, height: 80 } });
  });

  it('rejects SVG, even when declared as an image', () => {
    const svg = enc('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(validateImageUpload(svg, 'image/png')).toEqual({ ok: false, reason: 'not_image' });
    expect(validateImageUpload(svg)).toEqual({ ok: false, reason: 'not_image' });
  });

  it('rejects a PDF renamed to .png', () => {
    const pdf = enc('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n');
    expect(validateImageUpload(pdf, 'image/png')).toEqual({ ok: false, reason: 'not_image' });
  });

  it('rejects files over 5 MB and empty files', () => {
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    big.set(png());
    expect(validateImageUpload(big, 'image/png')).toEqual({ ok: false, reason: 'too_large' });
    expect(validateImageUpload(new Uint8Array(0))).toEqual({ ok: false, reason: 'empty' });
  });

  it('rejects bytes that do not match the declared type', () => {
    expect(validateImageUpload(jpeg(), 'image/png')).toEqual({ ok: false, reason: 'type_mismatch' });
  });
});
