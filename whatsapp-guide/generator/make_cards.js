// מפיק כרטיסי תמונה (1080x1350) מתוך cards.json
// הרצה: node make_cards.js [cards.json] [תיקיית פלט]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BRAND = {
  name: 'נתן',            // להחליף בלוגו הרשמי (קובץ PNG) כשיהיה
  primary: '#0E5E6F',     // צבע ראשי – להחליף בצבע המותג
  accent: '#F2A541',
  bg: '#FBF7F0',
  text: '#1F2A30',
};

const here = __dirname;
const fontUrl = 'data:font/ttf;base64,' + fs.readFileSync(path.join(here, 'fonts', 'Heebo.ttf')).toString('base64');

function html(card) {
  const title = card.title.split('\n').map(l => `<div>${l}</div>`).join('');
  const items = card.items.map(i => `<li>${i}</li>`).join('');
  return `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><style>
@font-face{font-family:Heebo;src:url('${fontUrl}');font-weight:100 900;}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;background:${BRAND.bg};font-family:Heebo,'Noto Color Emoji',sans-serif;color:${BRAND.text};
 display:flex;flex-direction:column;padding:80px 80px 0;}
.tag{align-self:flex-start;background:${BRAND.accent};color:#2b1d00;font-size:44px;font-weight:700;padding:10px 34px;border-radius:40px;}
h1{margin-top:50px;font-size:96px;line-height:1.12;font-weight:800;color:${BRAND.primary};}
ul{list-style:none;margin:60px 0;flex:1;justify-content:center;display:flex;flex-direction:column;gap:34px;}
li{font-size:54px;font-weight:500;line-height:1.25;background:#fff;border-right:14px solid ${BRAND.primary};padding:26px 34px;border-radius:18px;}
.foot{margin-top:auto;margin-left:-80px;margin-right:-80px;background:${BRAND.primary};color:#fff;display:flex;justify-content:space-between;align-items:center;padding:44px 80px;}
.foot .cta{font-size:50px;font-weight:700}
.foot .logo{font-size:64px;font-weight:900;letter-spacing:2px}
</style></head><body>
<div class="tag">${card.tag}</div>
<h1>${title}</h1>
<ul>${items}</ul>
<div class="foot"><span class="cta">${card.footer}</span><span class="logo">${BRAND.name}</span></div>
</body></html>`;
}

(async () => {
  const src = process.argv[2] || path.join(here, 'cards.json');
  const out = process.argv[3] || path.join(here, '..', 'cards');
  fs.mkdirSync(out, { recursive: true });
  const cards = JSON.parse(fs.readFileSync(src, 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const c of cards) {
    await page.setContent(html(c), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, c.file) });
    console.log('נוצר:', c.file);
  }
  await browser.close();
})();
