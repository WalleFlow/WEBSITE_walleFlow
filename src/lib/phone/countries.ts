/*
 * Country calling codes for the phone field of the lead form.
 *
 * Source: the regions of Google's libphonenumber metadata (ITU-T E.164 assignments), keyed by
 * ISO 3166-1 alpha-2. Every country or territory with its own calling code is listed; members of
 * the North American Numbering Plan share "1", and territories that use another country's plan
 * share that code (e.g. GG/IM/JE → 44, VA → 39, AX → 358). XK (Kosovo) is a user-assigned code
 * that CLDR and ITU use for +383. Ascension (AC) and Tristan da Cunha (TA) are left out: they are
 * not ISO 3166-1 codes (both are part of SH; a "+247…" number can still be typed in full).
 * Cuba, Iran and North Korea (comprehensive US sanctions) are not offered, and their calling codes
 * are rejected even when typed with "+" (`blockedCallingCodes`, D-197).
 *
 * Plain data shared by the client island and the server: no copy here. Country names come from
 * `Intl.DisplayNames` in the visitor's language (see `phoneCountryOptions`).
 */

export const phoneDialCodes = {
  AD: '376',
  AE: '971',
  AF: '93',
  AG: '1',
  AI: '1',
  AL: '355',
  AM: '374',
  AO: '244',
  AR: '54',
  AS: '1',
  AT: '43',
  AU: '61',
  AW: '297',
  AX: '358',
  AZ: '994',
  BA: '387',
  BB: '1',
  BD: '880',
  BE: '32',
  BF: '226',
  BG: '359',
  BH: '973',
  BI: '257',
  BJ: '229',
  BL: '590',
  BM: '1',
  BN: '673',
  BO: '591',
  BQ: '599',
  BR: '55',
  BS: '1',
  BT: '975',
  BW: '267',
  BY: '375',
  BZ: '501',
  CA: '1',
  CC: '61',
  CD: '243',
  CF: '236',
  CG: '242',
  CH: '41',
  CI: '225',
  CK: '682',
  CL: '56',
  CM: '237',
  CN: '86',
  CO: '57',
  CR: '506',
  CV: '238',
  CW: '599',
  CX: '61',
  CY: '357',
  CZ: '420',
  DE: '49',
  DJ: '253',
  DK: '45',
  DM: '1',
  DO: '1',
  DZ: '213',
  EC: '593',
  EE: '372',
  EG: '20',
  EH: '212',
  ER: '291',
  ES: '34',
  ET: '251',
  FI: '358',
  FJ: '679',
  FK: '500',
  FM: '691',
  FO: '298',
  FR: '33',
  GA: '241',
  GB: '44',
  GD: '1',
  GE: '995',
  GF: '594',
  GG: '44',
  GH: '233',
  GI: '350',
  GL: '299',
  GM: '220',
  GN: '224',
  GP: '590',
  GQ: '240',
  GR: '30',
  GT: '502',
  GU: '1',
  GW: '245',
  GY: '592',
  HK: '852',
  HN: '504',
  HR: '385',
  HT: '509',
  HU: '36',
  ID: '62',
  IE: '353',
  IL: '972',
  IM: '44',
  IN: '91',
  IO: '246',
  IQ: '964',
  IS: '354',
  IT: '39',
  JE: '44',
  JM: '1',
  JO: '962',
  JP: '81',
  KE: '254',
  KG: '996',
  KH: '855',
  KI: '686',
  KM: '269',
  KN: '1',
  KR: '82',
  KW: '965',
  KY: '1',
  KZ: '7',
  LA: '856',
  LB: '961',
  LC: '1',
  LI: '423',
  LK: '94',
  LR: '231',
  LS: '266',
  LT: '370',
  LU: '352',
  LV: '371',
  LY: '218',
  MA: '212',
  MC: '377',
  MD: '373',
  ME: '382',
  MF: '590',
  MG: '261',
  MH: '692',
  MK: '389',
  ML: '223',
  MM: '95',
  MN: '976',
  MO: '853',
  MP: '1',
  MQ: '596',
  MR: '222',
  MS: '1',
  MT: '356',
  MU: '230',
  MV: '960',
  MW: '265',
  MX: '52',
  MY: '60',
  MZ: '258',
  NA: '264',
  NC: '687',
  NE: '227',
  NF: '672',
  NG: '234',
  NI: '505',
  NL: '31',
  NO: '47',
  NP: '977',
  NR: '674',
  NU: '683',
  NZ: '64',
  OM: '968',
  PA: '507',
  PE: '51',
  PF: '689',
  PG: '675',
  PH: '63',
  PK: '92',
  PL: '48',
  PM: '508',
  PR: '1',
  PS: '970',
  PT: '351',
  PW: '680',
  PY: '595',
  QA: '974',
  RE: '262',
  RO: '40',
  RS: '381',
  RU: '7',
  RW: '250',
  SA: '966',
  SB: '677',
  SC: '248',
  SD: '249',
  SE: '46',
  SG: '65',
  SH: '290',
  SI: '386',
  SJ: '47',
  SK: '421',
  SL: '232',
  SM: '378',
  SN: '221',
  SO: '252',
  SR: '597',
  SS: '211',
  ST: '239',
  SV: '503',
  SX: '1',
  SY: '963',
  SZ: '268',
  TC: '1',
  TD: '235',
  TG: '228',
  TH: '66',
  TJ: '992',
  TK: '690',
  TL: '670',
  TM: '993',
  TN: '216',
  TO: '676',
  TR: '90',
  TT: '1',
  TV: '688',
  TW: '886',
  TZ: '255',
  UA: '380',
  UG: '256',
  US: '1',
  UY: '598',
  UZ: '998',
  VA: '39',
  VC: '1',
  VE: '58',
  VG: '1',
  VI: '1',
  VN: '84',
  VU: '678',
  WF: '681',
  WS: '685',
  XK: '383',
  YE: '967',
  YT: '262',
  ZA: '27',
  ZM: '260',
  ZW: '263',
} as const satisfies Record<string, string>;

export type PhoneCountryCode = keyof typeof phoneDialCodes;

/** Calling codes of Cuba, Iran and North Korea: not offered and not accepted (D-197). */
export const blockedCallingCodes = ['53', '98', '850'] as const;

/** Every ISO2 code of the list, in alphabetical order. */
export const phoneCountryCodes = Object.keys(phoneDialCodes) as PhoneCountryCode[];

/** Country preselected in the form (Walle serves US businesses). */
export const DEFAULT_PHONE_COUNTRY: PhoneCountryCode = 'US';

export function isPhoneCountryCode(value: string): value is PhoneCountryCode {
  return Object.hasOwn(phoneDialCodes, value);
}

/** ITU calling code of a country, without the "+" (e.g. "1", "44"). */
export function dialCodeOf(country: PhoneCountryCode): string {
  return phoneDialCodes[country];
}

/** One `<option>` of the country select: ISO2 value and "<localized name> (+<code>)" label. */
export interface PhoneCountryOption {
  value: PhoneCountryCode;
  label: string;
}

const optionsCache = new Map<string, PhoneCountryOption[]>();

/**
 * Country select options in the visitor's language, computed on the server: the default country
 * (United States) first, then alphabetical by localized name. Names come from
 * `Intl.DisplayNames`, so they are not copy in `messages`.
 */
export function phoneCountryOptions(locale: string): PhoneCountryOption[] {
  const cached = optionsCache.get(locale);
  if (cached) return cached;

  const names = new Intl.DisplayNames([locale], { type: 'region', fallback: 'code' });
  const nameOf = (code: PhoneCountryCode) => names.of(code) ?? code;
  const rest = phoneCountryCodes
    .filter((code) => code !== DEFAULT_PHONE_COUNTRY)
    .map((code) => ({ code, name: nameOf(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const ordered = [{ code: DEFAULT_PHONE_COUNTRY, name: nameOf(DEFAULT_PHONE_COUNTRY) }, ...rest];

  const options = ordered.map(({ code, name }) => ({
    value: code,
    label: `${name} (+${phoneDialCodes[code]})`,
  }));
  optionsCache.set(locale, options);
  return options;
}

/** Country shown for a calling code shared by several regions (libphonenumber's main country). */
const mainCountryOfCode: Partial<Record<string, PhoneCountryCode>> = {
  '1': 'US',
  '7': 'RU',
  '39': 'IT',
  '44': 'GB',
  '47': 'NO',
  '61': 'AU',
  '212': 'MA',
  '262': 'RE',
  '290': 'SH',
  '358': 'FI',
  '590': 'GP',
  '599': 'CW',
};

/**
 * Splits a stored E.164 number ("+442079460958") into the country whose calling code prefixes it
 * and the national digits ("2079460958"), to fill the country select and number field again.
 * A value that is not E.164 (empty, or being typed) comes back whole with the default country.
 */
export function splitE164(value: string): { country: PhoneCountryCode; national: string } {
  if (!/^\+[1-9]\d{6,14}$/.test(value)) return { country: DEFAULT_PHONE_COUNTRY, national: value };
  const digits = value.slice(1);
  // Calling codes are prefix-free (ITU-T E.164), so at most one length matches.
  for (const length of [1, 2, 3]) {
    const code = digits.slice(0, length);
    const countries = phoneCountryCodes.filter((candidate) => phoneDialCodes[candidate] === code);
    const country = mainCountryOfCode[code] ?? countries[0];
    if (country) return { country, national: digits.slice(length) };
  }
  return { country: DEFAULT_PHONE_COUNTRY, national: value };
}
