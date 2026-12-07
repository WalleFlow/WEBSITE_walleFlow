import { describe, expect, it } from 'vitest';
import { leadFieldsSchema, stripControlChars, type LeadFieldsInput } from '@/lib/validation/lead';

/** SA-008: control and bidi characters are removed before trimming and length checks. */

const NUL = String.fromCharCode(0);
const RLO = '‮';
const LRI = '⁦';
const PDI = '⁩';
const DEL = '\u007F';

const base: LeadFieldsInput = {
  name: 'Ana',
  email: 'ana@example.com',
  company: 'Sunset Boats',
  phone: '',
  businessType: 'rentals',
  monthlyVolume: '10k_50k',
  message: '',
  consentPrivacy: true,
  consentMarketing: false,
};

function parse(patch: Partial<LeadFieldsInput>) {
  const result = leadFieldsSchema.safeParse({ ...base, ...patch });
  if (!result.success) throw new Error(`unexpected failure: ${JSON.stringify(result.error.issues)}`);
  return result.data;
}

describe('stripControlChars', () => {
  it('removes NUL, DEL, escape and other C0 controls', () => {
    expect(stripControlChars(`a${NUL}b${DEL}c\u001B[31md\u0007`)).toBe('abc[31md');
  });

  it('removes bidi embedding, override and isolate controls', () => {
    expect(stripControlChars(`Ana ${RLO}gpj.exe${LRI}x${PDI}`)).toBe('Ana gpj.exex');
    for (const code of [0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069]) {
      expect(stripControlChars(`a${String.fromCharCode(code)}b`)).toBe('ab');
    }
  });

  it('turns line breaks and tabs into spaces on single-line fields', () => {
    expect(stripControlChars('Ana\nMaría\tPérez\r\nLópez')).toBe('Ana María Pérez López');
  });

  it('keeps LF and TAB on multiline fields and normalises CRLF/CR to LF', () => {
    expect(stripControlChars('line 1\r\nline 2\rline 3\n\tindented', { multiline: true })).toBe(
      'line 1\nline 2\nline 3\n\tindented',
    );
  });

  it('keeps accents, ñ, other scripts and emoji untouched', () => {
    const text = 'José Ñúñez · Café São Paulo — 日本語 🚤🌴 👩🏽‍💻';
    expect(stripControlChars(text)).toBe(text);
    expect(stripControlChars(text, { multiline: true })).toBe(text);
  });
});

describe('leadFieldsSchema sanitisation', () => {
  it('stores a message containing NUL (no more lost leads)', () => {
    const data = parse({ message: `Hello${NUL} there\nsecond line` });
    expect(data.message).toBe('Hello there\nsecond line');
    expect(data.message).not.toContain(NUL);
  });

  it('strips a right-to-left override from the name and company', () => {
    const data = parse({ name: `Ana ${RLO}zeréP`, company: `${RLO}Boats${PDI}` });
    expect(data.name).toBe('Ana zeréP');
    expect(data.company).toBe('Boats');
  });

  it('keeps a normal accented Spanish name and emoji', () => {
    const data = parse({
      name: '  María José Núñez ',
      company: 'Cafetería La Peña ☕',
      message: '¡Hola! ¿Podemos hablar? 🙂',
    });
    expect(data.name).toBe('María José Núñez');
    expect(data.company).toBe('Cafetería La Peña ☕');
    expect(data.message).toBe('¡Hola! ¿Podemos hablar? 🙂');
  });

  it('checks lengths after stripping (controls cannot pad a value past the minimum)', () => {
    const result = leadFieldsSchema.safeParse({ ...base, name: `A${NUL}${NUL}${RLO}` });
    expect(result.success).toBe(false);
  });

  it('cleans the "other" business type detail like the other single-line fields', () => {
    const data = parse({ businessType: 'other', businessTypeOther: ` ${RLO}Food${NUL} truck\n ` });
    expect(data.businessTypeOther).toBe('Food truck');
  });

  it('a value made only of controls becomes an empty optional message', () => {
    expect(parse({ message: `${NUL}${RLO}\r` }).message).toBeUndefined();
  });
});
