import { chromium } from '@playwright/test';
import {
  assertFontsPinned,
  CONTEXT_DEFAULTS,
  FIXED_TIME,
  MOBILE,
  PROJECT_OPTIONS,
  pinWebFonts,
} from '../src/support/environment.mts';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
const DEFAULT_ROUTES = ['/', '/about', '/live', '/studio'];

const VIEWPORTS = {
  mobile: PROJECT_OPTIONS['mobile-light'],
  'desktop-light': PROJECT_OPTIONS['desktop-light'],
  'desktop-dark': PROJECT_OPTIONS['desktop-dark'],
  'reflow-320': { ...MOBILE, viewport: { width: 320, height: 640 }, colorScheme: 'light' },
};

const audit = () => {
  const vw = document.documentElement.clientWidth;
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const toRgba = (color) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = '#000';
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const blend = (top, bottom) => {
    const a = top[3] + bottom[3] * (1 - top[3]);
    if (a === 0) return [255, 255, 255, 0];
    return [0, 1, 2].map((i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat(a);
  };
  const luminance = ([r, g, b]) => {
    const ch = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };
  const ratio = (a, b) => {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0;
  };
  const label = (el) => {
    const id = el.closest('[data-testid]')?.dataset.testid;
    const text = (el.textContent || el.getAttribute('aria-label') || el.getAttribute('alt') || '')
      .replace(/\s+/g, ' ')
      .trim();
    return `${el.tagName.toLowerCase()}${id ? `[in ${id}]` : ''} "${text.slice(0, 40)}"`;
  };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + scrollX, r.top + scrollY, r.width, r.height].map((v) => Math.round(v));
  };
  const all = [...document.querySelectorAll('body *')].filter(isVisible);
  const textLeaves = all.filter((el) =>
    [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()),
  );
  const interactive = all.filter((el) =>
    el.matches(
      'a[href], button, input, select, textarea, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])',
    ),
  );

  const clipsX = (el) => ['hidden', 'clip', 'auto', 'scroll'].includes(getComputedStyle(el).overflowX);
  const overflowing = all.filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.right <= vw + 1 && r.left >= -1) return false;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (clipsX(p)) return false;
    return true;
  });
  const overflowRoots = overflowing.filter((el) => !overflowing.includes(el.parentElement));

  const overlapCandidates = [...new Set([...textLeaves, ...interactive])];
  const overlaps = [];
  for (let i = 0; i < overlapCandidates.length; i++) {
    for (let j = i + 1; j < overlapCandidates.length; j++) {
      const a = overlapCandidates[i];
      const b = overlapCandidates[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 1 && h > 1 && w * h > 4) {
        overlaps.push({ a: label(a), b: label(b), area: Math.round(w * h), at: box(a) });
      }
    }
  }

  const clipped = all
    .filter((el) => {
      const cs = getComputedStyle(el);
      const hides = (v) => ['hidden', 'clip'].includes(v);
      const xCut = hides(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
      const yCut = hides(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
      return (xCut || yCut) && el.textContent?.trim();
    })
    .map((el) => {
      const cs = getComputedStyle(el);
      return {
        el: label(el),
        box: box(el),
        textOverflow: cs.textOverflow,
        lineClamp: cs.webkitLineClamp,
        intentionalTruncation: cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none',
      };
    });

  const centers = interactive.map((el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const targets = interactive
    .map((el, i) => {
      const r = el.getBoundingClientRect();
      const parentText = el.parentElement?.textContent?.trim() ?? '';
      const inline = el.tagName === 'A' && parentText.length > (el.textContent?.trim().length ?? 0) + 15;
      const nearest = Math.min(
        ...centers.filter((_, j) => j !== i).map(([x, y]) => Math.hypot(x - centers[i][0], y - centers[i][1])),
      );
      return {
        el: label(el),
        size: [Math.round(r.width), Math.round(r.height)],
        inline,
        nearestTargetPx: Number.isFinite(nearest) ? Math.round(nearest) : null,
        below24: r.width < 24 || r.height < 24,
        below44: r.width < 44 || r.height < 44,
      };
    })
    .filter((t) => t.below44);

  const contrast = [];
  const unverifiable = [];
  for (const el of textLeaves) {
    const cs = getComputedStyle(el);
    let fg = toRgba(cs.color);
    let opacity = 1;
    let bg = [255, 255, 255, 0];
    let image = false;
    const layers = [];
    for (let p = el; p; p = p.parentElement) {
      const pcs = getComputedStyle(p);
      opacity *= Number(pcs.opacity);
      if (pcs.backgroundImage !== 'none') {
        image = true;
        break;
      }
      const c = toRgba(pcs.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    if (image) {
      unverifiable.push({ el: label(el), reason: 'text over a gradient or image background', box: box(el) });
      continue;
    }
    for (const layer of layers.reverse()) bg = blend(layer, bg);
    bg = blend(bg, [255, 255, 255, 1]);
    fg = blend([fg[0], fg[1], fg[2], fg[3] * opacity], bg);
    const size = Number.parseFloat(cs.fontSize);
    const weight = Number.parseInt(cs.fontWeight, 10);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const value = ratio(fg, bg);
    const required = large ? 3 : 4.5;
    if (value < required) {
      contrast.push({
        el: label(el),
        ratio: Math.round(value * 100) / 100,
        required,
        fontSize: size,
        fontWeight: weight,
        fg: `rgb(${fg.slice(0, 3).map(Math.round).join(',')})`,
        bg: `rgb(${bg.slice(0, 3).map(Math.round).join(',')})`,
      });
    }
  }

  const imagesWithoutAlt = [...document.querySelectorAll('img:not([alt])')].map(label);
  const inventory = {
    headings: [...document.querySelectorAll('h1, h2, h3')]
      .filter(isVisible)
      .map((h) => `${h.tagName} ${h.textContent.trim()}`),
    testids: [...document.querySelectorAll('[data-testid]')].filter(isVisible).map((e) => e.dataset.testid),
    visibleNavLinks: [...document.querySelectorAll('header nav a')].filter(isVisible).length,
    menuButtons: [...document.querySelectorAll('header button')]
      .filter(isVisible)
      .map((b) => b.getAttribute('aria-label') || b.textContent.trim()),
  };

  return {
    viewportWidth: vw,
    documentWidth: document.documentElement.scrollWidth,
    horizontalScroll: document.documentElement.scrollWidth > vw + 1,
    overflowRoots: overflowRoots.map((el) => ({ el: label(el), box: box(el) })),
    overlaps: overlaps.slice(0, 30),
    clipped,
    smallTargets: targets,
    contrastFailures: contrast,
    contrastUnverifiable: unverifiable,
    imagesWithoutAlt,
    inventory,
  };
};

const toRoute = (arg) => {
  const msysRewritten = arg.match(/^[A-Za-z]:[\\/].*?[\\/]Git([\\/].*)?$/);
  if (msysRewritten) return (msysRewritten[1] ?? '/').replaceAll('\\', '/');
  if (arg.startsWith('/')) return arg;
  const spec = arg.match(/([^\\/]+?)(?:\.(?:locale|visual))?\.spec\.ts$/);
  const name = spec ? spec[1] : arg;
  return name === '' || name === 'home' ? '/' : `/${name}`;
};
const routes = process.argv.slice(2).map(toRoute);
const browser = await chromium.launch();
const report = {};
try {
  for (const route of routes.length ? routes : DEFAULT_ROUTES) {
    report[route] = {};
    for (const [name, options] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({ ...options, ...CONTEXT_DEFAULTS });
      const page = await context.newPage();
      await page.clock.setFixedTime(FIXED_TIME);
      const fontProblems = await pinWebFonts(page);
      const response = await page.goto(new URL(route, BASE_URL).href);
      await page.waitForLoadState('networkidle');
      if (!response?.ok() || (await page.locator('main').count()) === 0) {
        throw new Error(`No page to audit at ${route} (HTTP ${response?.status()}): error response or no <main>`);
      }
      await page.evaluate(() => document.fonts.ready);
      assertFontsPinned(fontProblems);
      report[route][name] = await page.evaluate(audit);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
