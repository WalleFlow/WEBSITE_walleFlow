import { readFile } from 'node:fs/promises';
import { ImageResponse } from 'next/og';

/*
 * Open Graph image (docs/05, docs/02): forest background, the "walle" logotype in Lato 900
 * lowercase, the page headline in Lato 900 and one thin ledger line with a teal dot as the only
 * ornament. 1200×630 PNG. Brand tokens from src/styles/globals.css.
 */

export const OG_SIZE = { width: 1200, height: 630 } as const;

const FOREST = '#0b4740';
const TEAL = '#2fb08e';
const WHITE = '#ffffff';
const MIST = '#e8efea';
/** Ledger rule on forest: sage at 40 % (globals.css --hairline on forest). */
const HAIRLINE = 'rgba(159, 181, 174, 0.45)';

const PAD_X = 88;
const TEXT_WIDTH = OG_SIZE.width - PAD_X * 2;

// Lato Black (OFL-1.1, @fontsource/lato 5.3.0, latin subset). Read once per server instance.
let latoBlack: Promise<Buffer> | null = null;
function loadLatoBlack(): Promise<Buffer> {
  latoBlack ??= readFile(new URL('../../assets/fonts/lato-latin-900-normal.woff', import.meta.url));
  return latoBlack;
}

/**
 * Font size so the longest line fits the text column and all lines fit the block height.
 * Lato Black averages ~0.45 em (0.48 keeps a margin) per character; capped between 52 and 92 px.
 */
export function headlineFontSize(lines: readonly string[]): number {
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const byWidth = TEXT_WIDTH / (longest * 0.48);
  const byHeight = 300 / (Math.max(1, lines.length) * 1.08);
  return Math.round(Math.max(52, Math.min(92, byWidth, byHeight)));
}

export async function renderOgImage({
  headline,
  logotype,
}: {
  headline: string;
  logotype: string;
}) {
  const lines = headline
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const fontSize = headlineFontSize(lines);

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: FOREST,
        fontFamily: 'Lato',
        position: 'relative',
      }}
    >
      {/* Logotype */}
      <div
        style={{
          display: 'flex',
          padding: `72px ${PAD_X}px 0`,
          color: WHITE,
          fontSize: 60,
          fontWeight: 900,
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        {logotype.toLowerCase()}
      </div>

      {/* Ledger line with the teal settlement dot */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 196,
          height: 2,
          backgroundColor: HAIRLINE,
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 196 - 9,
          left: OG_SIZE.width - PAD_X - 20,
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: TEAL,
          display: 'flex',
        }}
      />

      {/* Headline */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: `0 ${PAD_X}px 80px`,
          width: '100%',
          color: MIST,
          fontSize,
          fontWeight: 900,
          lineHeight: 1.06,
          letterSpacing: '-0.025em',
        }}
      >
        {lines.map((line, index) => (
          <div key={index} style={{ display: 'flex', maxWidth: TEXT_WIDTH, color: WHITE }}>
            {line}
          </div>
        ))}
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [{ name: 'Lato', data: await loadLatoBlack(), weight: 900, style: 'normal' }],
    },
  );
}
