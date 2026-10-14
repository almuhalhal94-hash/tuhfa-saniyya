// يرسم الصور الثابتة للعروض بمتصفح Playwright:
// خلفيات الشرائح، ونص الآيات بالرسم العثماني (خط Amiri Quran) حتى يظهر صحيحًا على أي جهاز.
const { chromium } = require('playwright');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const FONTS = path.join(__dirname, 'fonts');
// الخطوط مضمّنة base64 لأن الصفحة لا تقرأ ملفات محلية
const fontFace = (name, file) =>
  `@font-face{font-family:'${name}';src:url(data:font/${path.extname(file).slice(1)};base64,${fs.readFileSync(path.join(FONTS, file)).toString('base64')})}`;
const CSS_FONTS = fontFace('Amiri Quran', 'AmiriQuran-Regular.ttf') + fontFace('Hafs', 'UthmanicHafs1Ver18.woff2') + fontFace('Amiri', 'Amiri-Regular.ttf');

// نجمة ثمانية (مربعان متراكبان) كنقشة متكررة
const star = (cx, cy, r, attrs) => {
  const sq = (rot) => `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" transform="rotate(${rot} ${cx} ${cy})" ${attrs}/>`;
  return sq(0) + sq(45);
};

function patternSvg(color, opacity, cell = 120) {
  const r = cell * 0.26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${cell}">
    <g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.4">
      ${star(cell / 2, cell / 2, r, '')}
      ${star(0, 0, r * 0.55, '')}${star(cell, 0, r * 0.55, '')}${star(0, cell, r * 0.55, '')}${star(cell, cell, r * 0.55, '')}
    </g></svg>`;
}
const dataUri = (svg) => `url('data:image/svg+xml;utf8,${encodeURIComponent(svg)}')`;

const BACKGROUNDS = {
  dark: `<div style="width:1920px;height:1080px;background:
      radial-gradient(ellipse at 70% 30%, rgba(233,180,76,.16), transparent 55%),
      ${dataUri(patternSvg('#e9b44c', 0.13))},
      linear-gradient(135deg,#032a1c 0%,#053524 45%,#0a6e4b 100%);"></div>`,
  light: `<div style="width:1920px;height:1080px;position:relative;background:
      ${dataUri(patternSvg('#0a6e4b', 0.05, 150))}, #fbfaf6;">
      <div style="position:absolute;inset:0;background:
        radial-gradient(circle at 100% 0%, rgba(233,180,76,.22), transparent 28%),
        radial-gradient(circle at 0% 100%, rgba(10,110,75,.12), transparent 30%);"></div></div>`,
  map: `<div style="width:1920px;height:1080px;background:
      ${dataUri(patternSvg('#0a6e4b', 0.045, 150))},
      radial-gradient(circle at 50% 52%, #ffffff 0%, #f6f3e8 70%, #efe9d6 100%);"></div>`,
};

class Assets {
  constructor(outDir) {
    this.dir = outDir;
    fs.mkdirSync(outDir, { recursive: true });
  }
  async open() {
    this.browser = await chromium.launch();
    this.page = await this.browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1920, height: 1080 } });
  }
  async close() { await this.browser.close(); }

  async background(kind) {
    const file = path.join(this.dir, `bg-${kind}.jpg`);
    if (!fs.existsSync(file)) {
      const p = await this.browser.newPage({ viewport: { width: 1920, height: 1080 } });
      await p.setContent(`<body style="margin:0">${BACKGROUNDS[kind]}</body>`);
      await p.screenshot({ path: file, type: 'jpeg', quality: 88 });
      await p.close();
    }
    return file;
  }

  // يرجع {path, w, h} بالبوصة؛ maxW بالبوصة
  async text(text, { font = 'Hafs', size = 34, color = '#053524', maxW = 11.6, align = 'center', lh = 2.0 } = {}) {
    const key = crypto.createHash('md5').update(JSON.stringify([text, font, size, color, maxW, align, lh])).digest('hex').slice(0, 12);
    const file = path.join(this.dir, `t-${key}.png`);
    const meta = file + '.json';
    if (fs.existsSync(file) && fs.existsSync(meta)) return { path: file, ...JSON.parse(fs.readFileSync(meta, 'utf8')) };
    const px = 96;
    await this.page.setContent(`<html dir="rtl"><head><style>${CSS_FONTS}
      body{margin:0;background:transparent}
      #t{display:inline-block;max-width:${maxW * px}px;font-family:'${font}';font-size:${size}px;line-height:${lh};
         color:${color};text-align:${align};padding:2px 6px;white-space:pre-wrap}</style></head>
      <body><div id="t">${text}</div></body></html>`);
    await this.page.evaluate(() => document.fonts.ready);
    const el = await this.page.$('#t');
    const box = await el.boundingBox();
    await el.screenshot({ path: file, omitBackground: true });
    const dims = { w: box.width / px, h: box.height / px };
    fs.writeFileSync(meta, JSON.stringify(dims));
    return { path: file, ...dims };
  }
}

module.exports = { Assets };
