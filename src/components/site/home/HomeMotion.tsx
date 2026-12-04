'use client';

import { useEffect } from 'react';
import { NODE_KEYS, PINNED_QUERY, REST } from './journey';

const REDUCED = '(prefers-reduced-motion: reduce)';

type Surface = 'forest' | 'cream' | 'deep';

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const money = (value: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * Pinned schedule: progress through the pinned distance → position of the drop between the four
 * nodes. It pauses briefly on each node, then travels to the next.
 */
const SCHEDULE = [0, 0.06, 0.28, 0.36, 0.46, 0.54, 0.76, 1] as const;
const LIT_AT = { approved: 0.28, converted: 0.46, settled: 0.76 } as const;
const STEP_AT = { two: 0.17, three: 0.65 } as const;

/** Background crossfade window: starts when a seam reaches 55% of the viewport, lasts 10%. */
const BLEND_START = 0.55;
const BLEND_SPAN = 0.1;

function dropFraction(s: number, f: readonly number[]): number {
  const stops = [f[0], f[0], f[1], f[1], f[2], f[2], f[3], f[3]] as number[];
  for (let i = 1; i < SCHEDULE.length; i += 1) {
    const a = SCHEDULE[i - 1]!;
    const b = SCHEDULE[i]!;
    if (s <= b) {
      const t = b === a ? 1 : (s - a) / (b - a);
      // Smooth departure and arrival on each node.
      const eased = t * t * (3 - 2 * t);
      return stops[i - 1]! + (stops[i]! - stops[i - 1]!) * eased;
    }
  }
  return stops[stops.length - 1]!;
}

/** Restores the server-rendered final states (reduced motion, or the island unmounting). */
function restoreStatic(root: HTMLElement) {
  for (const name of ['blend', 'journey', 'phase', 'settled', 'heroDrop'] as const) delete root.dataset[name];
  root.dataset.lit = NODE_KEYS.join(' ');
  root.dataset.step = '1';
  root.querySelectorAll<HTMLElement>('[data-home-section]').forEach((section) => {
    section.dataset.surface = section.dataset.surfaceBase ?? 'forest';
  });
  root.querySelectorAll<HTMLElement>('[data-wallet-value]').forEach((node) => {
    if (node.dataset.target) node.textContent = node.dataset.target;
  });
  root.querySelectorAll<HTMLElement>('[data-wait-bar], [data-panel-drop], [data-panel-trail]').forEach((node) => {
    node.style.transform = '';
  });
  root.querySelector<HTMLElement>('[data-reveal]')?.setAttribute('data-reveal', '');
}

function start(root: HTMLElement): () => void {
  const pinQuery = window.matchMedia(PINNED_QUERY);
  const q = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T & HTMLElement>(selector);
  const qa = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

  const sections = qa('[data-home-section]');
  const bases = sections.map((section) => (section.dataset.surfaceBase ?? 'forest') as Surface);
  const creamLayer = q('[data-blend-layer="cream"]');
  const deepLayer = q('[data-blend-layer="deep"]');
  const tracks = qa('[data-track]');
  const junction = q('[data-junction]');
  const pin = q('[data-journey-pin]');
  const panel = q('[data-journey-panel]');
  const panelNodes = qa('[data-panel-node]');
  const eyebrows = qa('[data-step-item] [data-step-eyebrow]');
  const stepNodes = qa('[data-step-node]');
  const panelDrop = q('[data-panel-drop]');
  const panelTrail = q('[data-panel-trail]');
  const wallets = qa('[data-wallet-value]');
  const slowBar = q('[data-wait-bar="slow"]');
  const fastBar = q('[data-wait-bar="fast"]');
  const statement = q('[data-reveal]');

  for (const wallet of wallets) wallet.dataset.target ??= wallet.textContent ?? '';
  const target = Number.parseFloat((wallets[0]?.dataset.target ?? '0').replace(/,/g, '')) || 0;

  let tops: number[] = [];
  let pinned = false;
  let landing = 0;
  let trackEnd = 0;
  let pinTop = 0;
  let pinRange = 1;
  let panelHeight = 1;
  let fractions = [0.2, 0.45, 0.57, 0.7];
  let stepNodeY = [0, 0, 0];
  let barTop = 0;

  let lastSurface: Surface | null = null;
  let lastLit = '';
  let lastStep = '';
  let lastPhase = '';
  let settled: boolean | null = null;
  let walletArmed = false;
  let countFrame = 0;
  let frame = 0;

  const setWallets = (value: number) => {
    const text = money(value);
    for (const wallet of wallets) wallet.textContent = text;
  };

  const countUp = () => {
    cancelAnimationFrame(countFrame);
    const begin = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - begin) / 900);
      setWallets(target * easeOutCubic(t));
      if (t < 1) countFrame = requestAnimationFrame(tick);
    };
    countFrame = requestAnimationFrame(tick);
  };

  const measure = () => {
    const sy = window.scrollY;
    const vh = window.innerHeight;
    const docTop = (node: Element) => node.getBoundingClientRect().top + sy;
    tops = sections.map(docTop);
    const rootTop = docTop(root);
    pinned = pinQuery.matches;
    landing = junction ? junction.getBoundingClientRect().bottom + sy : rootTop;

    if (pin && panel) {
      pinTop = docTop(pin);
      pinRange = Math.max(pin.offsetHeight - vh, 1);
      panelHeight = panel.offsetHeight || vh;
    }

    if (pinned && panel) {
      const panelTop = panel.getBoundingClientRect().top;
      const centers = eyebrows.map((eyebrow) => {
        const box = eyebrow.getBoundingClientRect();
        return (box.top + box.height / 2 - panelTop) / panelHeight;
      });
      if (centers.length === 3) {
        const [tap, approved, settle] = centers as [number, number, number];
        fractions = [tap, approved, approved + (settle - approved) * 0.45, settle];
      }
      panelNodes.forEach((node, index) => {
        node.style.top = `${(fractions[index] ?? 0) * 100}%`;
      });
      trackEnd = pinTop + fractions[0]! * panelHeight;
    } else {
      stepNodeY = stepNodes.map((node) => {
        const box = node.getBoundingClientRect();
        return box.top + box.height / 2 + sy;
      });
      trackEnd = stepNodeY[2] ?? landing;
    }

    for (const track of tracks) {
      track.style.top = `${landing - rootTop}px`;
      track.style.height = `${Math.max(trackEnd - landing, 0)}px`;
    }
    barTop = slowBar ? docTop(slowBar) : 0;
  };

  const update = () => {
    frame = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;

    // 1. Background: a short, eased crossfade while the seam between two sections crosses the
    //    middle of the viewport (55% → 45%). A long window lingered on the muddy sRGB midpoint
    //    between forest and cream; this one reads as a deliberate change of page.
    let index = 0;
    for (let i = 0; i < tops.length; i += 1) if (tops[i]! - y <= vh * BLEND_START) index = i;
    const linear = index === 0 ? 1 : clamp((vh * BLEND_START - (tops[index]! - y)) / (vh * BLEND_SPAN));
    const progress = linear * linear * (3 - 2 * linear);
    const from = bases[Math.max(index - 1, 0)] ?? 'forest';
    const to = bases[index] ?? 'forest';
    const weight = { forest: 0, cream: 0, deep: 0 };
    weight[from] += 1 - progress;
    weight[to] += progress;
    // Layers stack forest < cream < deep: an opaque lower layer makes the upper one's opacity a
    // straight mix between the two surfaces.
    if (deepLayer) deepLayer.style.opacity = String(weight.deep);
    if (creamLayer) creamLayer.style.opacity = String(weight.deep > 0 ? (weight.cream > 0 ? 1 : 0) : weight.cream);
    const surface = progress < 0.5 ? from : to;
    if (surface !== lastSurface) {
      lastSurface = surface;
      for (const section of sections) section.dataset.surface = surface;
    }

    // 2. The wait: the slow bar fills while it rises through the viewport; the fast one at once.
    const barProgress = clamp((vh * 0.9 - (barTop - y)) / (vh * 0.55));
    if (slowBar) slowBar.style.transform = `scaleX(${barProgress})`;
    if (fastBar) fastBar.style.transform = `scaleX(${clamp(barProgress * 6)})`;

    // 3. The journey.
    const lit = new Set<string>();
    let step = 1;
    let phase = 'before';
    if (pinned) {
      const travelled = y - pinTop;
      const s = clamp(travelled / pinRange);
      phase = travelled < 0 ? 'before' : travelled < pinRange ? 'pin' : 'after';
      const fraction = dropFraction(s, fractions);
      if (panelDrop) panelDrop.style.transform = `translateY(${fraction * panelHeight}px)`;
      if (panelTrail) panelTrail.style.transform = `scaleY(${fraction})`;
      if (phase !== 'before' || y + vh * REST >= trackEnd - 1) lit.add('tap');
      if (s >= LIT_AT.approved) lit.add('approved');
      if (s >= LIT_AT.converted) lit.add('converted');
      if (s >= LIT_AT.settled) lit.add('settled');
      step = s < STEP_AT.two ? 1 : s < STEP_AT.three ? 2 : 3;
    } else {
      const drop = Math.min(Math.max(landing, y + vh * REST), trackEnd);
      if (drop >= (stepNodeY[0] ?? Infinity) - 1) lit.add('tap');
      if (drop >= (stepNodeY[1] ?? Infinity) - 1) {
        lit.add('approved');
        lit.add('converted');
      }
      if (drop >= (stepNodeY[2] ?? Infinity) - 1) lit.add('settled');
      step = lit.has('settled') ? 3 : lit.has('approved') ? 2 : 1;
    }

    const litValue = NODE_KEYS.filter((key) => lit.has(key)).join(' ');
    if (litValue !== lastLit) root.dataset.lit = lastLit = litValue;
    if (String(step) !== lastStep) root.dataset.step = lastStep = String(step);
    if (phase !== lastPhase) root.dataset.phase = lastPhase = phase;

    // The wallet keeps its server value (+ 232.80) until the count-up is about to run: it only
    // reads 0.00 once the drop has passed "Approved" and is on its way to "Settled". A visitor (or
    // a capture) that never gets there sees the real figure, never 0.00.
    const isSettled = lit.has('settled');
    const armed = !isSettled && lit.has('approved');
    if (isSettled !== settled || armed !== walletArmed) {
      const first = settled === null;
      if (isSettled) {
        if (settled !== true) {
          root.dataset.settled = '';
          if (first || !walletArmed) setWallets(target);
          else countUp();
        }
      } else {
        delete root.dataset.settled;
        cancelAnimationFrame(countFrame);
        setWallets(armed ? 0 : target);
      }
      settled = isSettled;
      walletArmed = armed;
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const remeasure = () => {
    measure();
    schedule();
  };

  // Hand-off from the CSS hero choreography to the scroll-driven drop.
  const runDrop = q('[data-run-drop]');
  let handedOff = false;
  const handOff = () => {
    if (handedOff) return;
    handedOff = true;
    root.dataset.heroDrop = 'done';
    root.dataset.journey = 'on';
  };
  const animations = runDrop?.getAnimations() ?? [];
  if (animations.length === 0) handOff();
  else void Promise.all(animations.map((animation) => animation.finished)).then(handOff, handOff);
  const fallback = window.setTimeout(handOff, 3200);

  // The Statement: revealed line by line the first time it enters, if it starts off screen.
  let revealObserver: IntersectionObserver | null = null;
  if (statement && statement.getBoundingClientRect().top > window.innerHeight) {
    statement.dataset.reveal = 'pending';
    revealObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          statement.dataset.reveal = 'done';
          revealObserver?.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    revealObserver.observe(statement);
  }

  root.dataset.blend = '';
  measure();
  update();

  const resizeObserver = new ResizeObserver(remeasure);
  resizeObserver.observe(root);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', remeasure);
  pinQuery.addEventListener('change', remeasure);

  return () => {
    window.clearTimeout(fallback);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(countFrame);
    resizeObserver.disconnect();
    revealObserver?.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', remeasure);
    pinQuery.removeEventListener('change', remeasure);
    restoreStatic(root);
  };
}

/**
 * The Home's motion island (no markup): interpolated background between sections, the wait bars,
 * the hand-off from the hero choreography to the travelling drop, the pinned settlement journey
 * (drop, nodes, stage, gold moment, wallet counter) and the Statement reveal. It only writes data
 * attributes, transforms and opacity; CSS does the rest. With reduced motion it does nothing and
 * the server-rendered final states stay.
 */
export function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-home]');
    if (!root) return;
    const reduced = window.matchMedia(REDUCED);
    let stop = reduced.matches ? () => {} : start(root);
    const onChange = () => {
      stop();
      stop = reduced.matches ? () => {} : start(root);
    };
    reduced.addEventListener('change', onChange);
    return () => {
      reduced.removeEventListener('change', onChange);
      stop();
    };
  }, []);

  return null;
}
