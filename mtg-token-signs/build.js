// Builds the token sign images for a Santek EZ Sign 4-color e-paper display.
//
//   node build.js                      all tokens, both sizes
//   node build.js --only zombie,clue   just these tokens
//   node build.js --size 4.2           just one size (4.2 or 2.9)
//   node build.js --preview DIR        also write 3x enlargements to DIR
//
// Each card is laid out in HTML, rendered by Chromium at 4x, then reduced
// to the display's size so every pixel is exactly one of the four inks:
// black, white, red or yellow. No dithering, no in-between shades.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const SS = 4; // supersampling factor
const PALETTE = [
  [255, 255, 255], // white
  [0, 0, 0],       // black
  [255, 0, 0],     // red
  [255, 255, 0],   // yellow
];

const SIZES = {
  '4.2': { w: 400, h: 300, dir: 'signs/4.2in' },
  '2.9': { w: 384, h: 168, dir: 'signs/2.9in' },
};

// Header colors stand in for the token's Magic color, since the panel
// has no green or blue ink.
const SCHEMES = {
  white:     { bg: '#fff', fg: '#000', label: 'White' },
  black:     { bg: '#000', fg: '#fff', label: 'Black' },
  red:       { bg: '#f00', fg: '#fff', label: 'Red' },
  green:     { bg: '#000', fg: '#ff0', label: 'Green' },
  blue:      { bg: '#000', fg: '#fff', label: 'Blue' },
  colorless: { bg: '#ff0', fg: '#000', label: 'Colorless' },
};

function args() {
  const a = process.argv.slice(2);
  const out = { only: null, sizes: Object.keys(SIZES), preview: null };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--only') out.only = a[++i].split(',');
    else if (a[i] === '--size') out.sizes = [a[++i]];
    else if (a[i] === '--preview') out.preview = a[++i];
  }
  return out;
}

function fontFace(family, weight, file) {
  const b64 = fs.readFileSync(path.join(ROOT, 'fonts', file)).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
}

const FONTS = [
  fontFace('Cinzel', 700, 'cinzel-latin-700-normal.woff2'),
  fontFace('Cinzel', 900, 'cinzel-latin-900-normal.woff2'),
  fontFace('Inter', 600, 'inter-latin-600-normal.woff2'),
  fontFace('Inter', 700, 'inter-latin-700-normal.woff2'),
  fontFace('Inter', 800, 'inter-latin-800-normal.woff2'),
].join('\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// {T}, {2}, {C} become small round symbols.
function rulesHTML(text) {
  return esc(text).replace(/\{([^}]+)\}/g, (_, s) => `<span class="sym">${s}</span>`);
}

function artSVG(slug) {
  const file = path.join(ROOT, 'art', `${slug}.svg`);
  if (!fs.existsSync(file)) {
    return `<svg viewBox="0 0 240 224" preserveAspectRatio="xMidYMid slice"><rect width="240" height="224" fill="#fff"/><text x="120" y="120" text-anchor="middle" font-size="20" font-family="Inter" font-weight="800">NO ART</text></svg>`;
  }
  let svg = fs.readFileSync(file, 'utf8').replace(/<\?xml[^>]*>\s*/, '');
  // The frame decides the size; the art fills it and is cropped to fit.
  svg = svg.replace(/<svg\b([^>]*)>/, (m, attrs) => {
    attrs = attrs.replace(/\s(width|height|preserveAspectRatio)="[^"]*"/g, '');
    return `<svg${attrs} preserveAspectRatio="xMidYMid slice">`;
  });
  return svg;
}

function typeLine(t) {
  if (t.kind === 'artifact') return 'Artifact';
  if (t.kind === 'artifact-creature') return 'Artifact Creature';
  return 'Creature';
}

function cardHTML(t, sizeKey) {
  const sc = SCHEMES[t.color];
  const isArtifact = t.kind === 'artifact';
  // 2.9": one line, e.g. "Black Creature Token". Artifacts are always colorless, so they skip the color.
  const kicker = sizeKey === '2.9'
    ? (t.kind === 'creature' ? `${sc.label} Creature Token` : `${typeLine(t)} Token`)
    : sc.label;
  const body = isArtifact
    ? `<div class="rules">${rulesHTML(t.text)}</div>`
    : `<div class="abils">${t.abilities.map((a) => `<div class="abil">${esc(a)}</div>`).join('')}</div>
       <div class="pt">${esc(t.pt)}</div>`;

  const css42 = `
    .card{width:400px;height:300px}
    .head{position:absolute;left:0;top:0;right:0;height:52px;background:${sc.bg};color:${sc.fg};
          display:flex;align-items:center;padding:0 14px;box-sizing:border-box;
          border-bottom:3px solid #000}
    .name{font:900 36px/1 Cinzel;white-space:nowrap;padding-top:3px;flex:0 1 auto}
    .tag{margin-left:auto;flex:none;font:800 11px/1 Inter;letter-spacing:2px;padding:5px 5px 4px 7px;border:2.5px solid currentColor;border-radius:4px}
    .art{position:absolute;left:10px;top:61px;width:244px;height:230px;border:3px solid #000;box-sizing:border-box;overflow:hidden;background:#fff}
    .side{position:absolute;left:264px;top:62px;width:126px;bottom:9px;display:flex;flex-direction:column}
    .kicker{font:800 11px/1.2 Inter;letter-spacing:1.6px;text-transform:uppercase}
    .type{font:700 19px/1.1 Cinzel;margin-top:4px}
    .rule{height:3px;background:#000;margin:8px 0 9px}
    .abil{font:800 19px/1.25 Inter}
    .pt{margin-top:auto;align-self:flex-end;background:#000;color:#ff0;font:900 42px/1 Cinzel;
        padding:7px 12px 5px;border-radius:9px;min-width:72px;text-align:center}
    .rules{font:700 14px/1.32 Inter}
    .sym{display:inline-block;width:16px;height:16px;border-radius:50%;background:#000;color:#fff;
         font:800 11px/16px Inter;text-align:center;vertical-align:-2px}
  `;
  const css29 = `
    .card{width:384px;height:168px}
    .art{position:absolute;left:0;top:0;width:171px;height:168px;border-right:3px solid #000;box-sizing:border-box;overflow:hidden;background:#fff}
    .head{position:absolute;left:171px;top:0;right:0;height:44px;background:${sc.bg};color:${sc.fg};
          display:flex;align-items:center;padding:0 10px;box-sizing:border-box;border-bottom:3px solid #000}
    .name{font:900 28px/1 Cinzel;white-space:nowrap;padding-top:2px}
    .tag{display:none}
    .side{position:absolute;left:181px;top:51px;right:8px;bottom:7px;display:flex;flex-direction:column}
    .kicker{font:800 10px/1.2 Inter;letter-spacing:1.3px;text-transform:uppercase}
    .type{font:700 15px/1.1 Cinzel;margin-top:2px}
    .rule{display:none}
    .abils{margin-top:6px}
    .abil{font:800 16px/1.2 Inter}
    .pt{position:absolute;right:0;bottom:0;background:#000;color:#ff0;font:900 32px/1 Cinzel;
        padding:5px 10px 3px;border-radius:8px;min-width:56px;text-align:center}
    .rules{font:700 12.5px/1.28 Inter;margin-top:5px}
    .sym{display:inline-block;width:14px;height:14px;border-radius:50%;background:#000;color:#fff;
         font:800 10px/14px Inter;text-align:center;vertical-align:-2px}
  `;
  const typeHTML = sizeKey === '2.9'
    ? `<div class="kicker">${esc(kicker)}</div>`
    : `<div class="kicker">${esc(kicker)}</div><div class="type">${esc(typeLine(t))}</div><div class="rule"></div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${FONTS}
    html,body{margin:0;padding:0;background:#fff}
    .card{position:relative;overflow:hidden;background:#fff;color:#000;font-family:Inter}
    .art svg{display:block;width:100%;height:100%}
    ${sizeKey === '2.9' ? css29 : css42}
  </style></head><body>
    <div class="card" id="card">
      <div class="head"><div class="name" id="name">${esc(t.name)}</div><div class="tag" id="tag">TOKEN</div></div>
      <div class="art">${artSVG(t.slug)}</div>
      <div class="side">${typeHTML}${body}</div>
    </div>
    <script>
      // Shrink the name until it fits on one line.
      const n = document.getElementById('name');
      const tag = document.getElementById('tag');
      const room = n.parentElement.clientWidth - parseFloat(getComputedStyle(n.parentElement).paddingLeft) * 2
        - (tag.offsetWidth ? tag.offsetWidth + 12 : 0);
      let fs = parseFloat(getComputedStyle(n).fontSize);
      while (n.scrollWidth > room && fs > 12) { fs -= 1; n.style.fontSize = fs + 'px'; }
    </script>
  </body></html>`;
}

// Reduce the 4x render to 1x. Each output pixel takes the ink that covers
// most of its 4x4 block; dark inks get a small boost so thin lines survive.
async function quantize(page, buf, w, h) {
  const b64 = buf.toString('base64');
  const dataUrl = await page.evaluate(async ({ b64, w, h, S, PAL }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w * S; c.height = h * S;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const src = ctx.getImageData(0, 0, w * S, h * S).data;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const od = octx.createImageData(w, h);
    const weight = [1, 1.3, 1.2, 1.1];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const counts = [0, 0, 0, 0];
        for (let sy = 0; sy < S; sy++) {
          for (let sx = 0; sx < S; sx++) {
            const i = ((y * S + sy) * w * S + (x * S + sx)) * 4;
            const r = src[i], g = src[i + 1], b = src[i + 2];
            let best = 0, bd = Infinity;
            for (let p = 0; p < 4; p++) {
              const dr = r - PAL[p][0], dg = g - PAL[p][1], db = b - PAL[p][2];
              const d = dr * dr + dg * dg + db * db;
              if (d < bd) { bd = d; best = p; }
            }
            counts[best]++;
          }
        }
        let pick = 0, ps = -1;
        for (let p = 0; p < 4; p++) {
          const s = counts[p] * weight[p];
          if (s > ps) { ps = s; pick = p; }
        }
        const o = (y * w + x) * 4;
        od.data[o] = PAL[pick][0]; od.data[o + 1] = PAL[pick][1]; od.data[o + 2] = PAL[pick][2]; od.data[o + 3] = 255;
      }
    }
    octx.putImageData(od, 0, 0);
    return out.toDataURL('image/png');
  }, { b64, w, h, S: SS, PAL: PALETTE });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

async function enlarge(page, buf, w, h, k) {
  const b64 = buf.toString('base64');
  const dataUrl = await page.evaluate(async ({ b64, w, h, k }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w * k; c.height = h * k;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w * k, h * k);
    return c.toDataURL('image/png');
  }, { b64, w, h, k });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

(async () => {
  const opt = args();
  const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens.json'), 'utf8'))
    .filter((t) => !opt.only || opt.only.includes(t.slug));
  const browser = await chromium.launch();
  const tool = await browser.newPage();
  await tool.setContent('<html><body></body></html>');
  if (opt.preview) fs.mkdirSync(opt.preview, { recursive: true });

  for (const sizeKey of opt.sizes) {
    const size = SIZES[sizeKey];
    const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: SS });
    const page = await ctx.newPage();
    fs.mkdirSync(path.join(ROOT, size.dir), { recursive: true });
    for (const t of tokens) {
      await page.setContent(cardHTML(t, sizeKey), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const shot = await page.locator('#card').screenshot({ type: 'png' });
      const png = await quantize(tool, shot, size.w, size.h);
      fs.writeFileSync(path.join(ROOT, size.dir, `${t.slug}.png`), png);
      if (opt.preview) {
        const big = await enlarge(tool, png, size.w, size.h, 3);
        fs.writeFileSync(path.join(opt.preview, `${sizeKey}-${t.slug}.png`), big);
      }
      process.stdout.write(`${sizeKey} ${t.slug}\n`);
    }
    await ctx.close();
  }
  await browser.close();
})();
