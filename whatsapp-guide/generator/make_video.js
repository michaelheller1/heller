// מפיק סרטון שקפים מונפש (MP4, 720x900, בלי קול, עם כתוביות גדולות)
// הרצה: node make_video.js [chair|pesach|purim] [קובץ פלט]
// דורש ffmpeg. כל שקף הוא HTML עם אנימציות CSS; הסקריפט "מקפיא" כל פריים ומצלם אותו.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const W = 720, H = 900, FPS = 24;
const here = __dirname;
const font = 'data:font/ttf;base64,' + fs.readFileSync(path.join(here, 'fonts', 'Heebo.ttf')).toString('base64');
const C = { primary: '#0E5E6F', accent: '#F2A541', bg: '#FBF7F0', text: '#1F2A30' };

// דמות יושבת על כיסא. move = איזה איבר זז: knee | shoulders | feet
function figure(move) {
  return `<svg viewBox="0 0 480 480" width="430" height="430">
  <rect x="140" y="300" width="130" height="16" rx="6" fill="#B98B5A"/>
  <rect x="140" y="150" width="16" height="166" rx="6" fill="#B98B5A"/>
  <rect x="150" y="316" width="12" height="120" fill="#B98B5A"/><rect x="250" y="316" width="12" height="120" fill="#B98B5A"/>
  <line x1="40" y1="440" x2="440" y2="440" stroke="#d8cfc2" stroke-width="6" stroke-linecap="round"/>
  <g stroke="${C.primary}" stroke-width="22" stroke-linecap="round" fill="none">
    <g class="${move === 'shoulders' ? 'shrug' : ''}">
      <circle cx="200" cy="105" r="36" fill="${C.primary}" stroke="none"/>
      <line x1="200" y1="160" x2="200" y2="290"/>
      <line x1="200" y1="175" x2="230" y2="270"/>
    </g>
    <line x1="200" y1="292" x2="300" y2="292"/>
    <g class="${move === 'knee' ? 'knee' : ''}">
      <line x1="300" y1="292" x2="300" y2="420"/>
      <line class="${move === 'feet' ? 'foot' : ''}" x1="300" y1="425" x2="345" y2="425"/>
    </g>
    ${move === 'knee' ? '<line x1="255" y1="292" x2="255" y2="420" opacity=".45"/><line x1="255" y1="425" x2="300" y2="425" opacity=".45"/>' : ''}
  </g>
</svg>`;
}

const chair = [
  { dur: 5, body: `<div class="center"><div class="tag in d0">תנועה בישיבה</div>
     <h1 class="in d1">3 תרגילים<br>על הכיסא</h1><p class="in d2">2 דקות שעושות טוב לגוף</p></div>` },
  { dur: 9, fig: 'knee', num: '1', title: 'יישור ברך', cap: 'מיישרים ברך אחת, מחזיקים 3 שניות ומורידים', count: '10 פעמים בכל רגל' },
  { dur: 9, fig: 'shoulders', num: '2', title: 'הרמת כתפיים', cap: 'מרימים כתפיים לאוזניים ומשחררים לאט', count: '10 פעמים' },
  { dur: 9, fig: 'feet', num: '3', title: 'עקבים ואצבעות', cap: 'מרימים עקבים, ואז מרימים אצבעות', count: '15 פעמים' },
  { dur: 4, body: `<div class="center"><h2 class="in d0">חשוב</h2><ul>
     <li class="in d1">עושים בקצב שלכם</li><li class="in d2">כואב? עוצרים</li><li class="in d3">שאלות? מתייעצים עם הרופא</li></ul></div>` },
  { dur: 5, body: `<div class="center"><h2 class="in d0">רוצים לבדוק אם<br>מגיעות לכם שעות<br>טיפול בבית?</h2>
     <div class="cta in d1">השיבו 1 בהודעה</div><div class="logo in d2">נתן</div></div>` },
];

// שקף "טיפ": אימוג'י גדול, מספר, כותרת וכתובית
const tip = (num, emoji, title, cap) => ({ dur: 7, body: `<div class="top"><span class="num in d0">${num}</span><h2 class="in d0">${title}</h2></div>
  <div class="fig"><div class="emoji">${emoji}</div></div><div class="cap in d1">${cap}</div>` });
const opening = (tag, title, sub) => ({ dur: 4, body: `<div class="center"><div class="tag in d0">${tag}</div>
  <h1 class="in d1">${title}</h1><p class="in d2">${sub}</p></div>` });
const closing = { dur: 5, body: `<div class="center"><h2 class="in d0">יש לכם שאלה,<br>או רוצים לבדוק אם<br>מגיעות לכם שעות<br>טיפול בבית?</h2>
  <div class="cta in d1">השיבו 1 בהודעה</div><div class="logo in d2">נתן</div></div>` };

const SETS = {
  chair,
  pesach: [
    opening('פסח', 'חג טעים<br>וקל יותר', '3 טיפים קטנים לחג'),
    tip('1', '💧', 'שותים עם המצות', 'כוס מים עם כל מצה, ועוד כוס בין הארוחות'),
    tip('2', '🥗', 'חצי צלחת ירקות', 'ומצה מקמח מלא, אם אפשר'),
    tip('3', '🚶', 'הליכה קצרה', 'אחרי הסעודה עוזרת לעיכול'),
    closing,
  ],
  purim: [
    opening('פורים', 'פורים מתוק<br>במידה', '3 טיפים קטנים לחג'),
    tip('1', '🍬', 'שניים-שלושה ממתקים', 'ממשלוח המנות. את השאר שומרים למחר'),
    tip('2', '🍊', 'פרי או אגוזים', 'מוסיפים לצלחת לצד המתוק'),
    tip('3', '💧', 'כוס מים', 'בין עוגייה לעוגייה'),
    closing,
  ],
};

function slideHtml(s) {
  let inner = s.body;
  if (!inner) {
    inner = `<div class="top"><span class="num in d0">${s.num}</span><h2 class="in d0">${s.title}</h2></div>
      <div class="fig">${figure(s.fig)}</div>
      <div class="cap in d1">${s.cap}</div><div class="count in d2">${s.count}</div>`;
  }
  return `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><style>
@font-face{font-family:Heebo;src:url('${font}');font-weight:100 900;}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${W}px;height:${H}px;background:${C.bg};font-family:Heebo,sans-serif;color:${C.text};overflow:hidden;
 display:flex;flex-direction:column;align-items:center;padding:50px 46px;animation:fade .4s both}
.center{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:34px}
.tag{background:${C.accent};font-size:34px;font-weight:700;padding:8px 28px;border-radius:30px}
h1{font-size:84px;line-height:1.1;font-weight:800;color:${C.primary}}
h2{font-size:54px;line-height:1.2;font-weight:800;color:${C.primary}}
p{font-size:40px}
ul{list-style:none;display:flex;flex-direction:column;gap:22px}
li{font-size:46px;font-weight:600;background:#fff;padding:14px 30px;border-radius:16px;border-right:10px solid ${C.primary}}
.top{display:flex;align-items:center;gap:20px;align-self:stretch}
.num{background:${C.primary};color:#fff;font-size:50px;font-weight:800;width:80px;height:80px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.fig{flex:1;display:flex;align-items:center}
.emoji{font-family:'Noto Color Emoji';font-size:230px;animation:pop .7s .3s both,beat 1.6s ease-in-out 1.2s infinite}
@keyframes pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
@keyframes beat{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.cap{font-size:42px;font-weight:600;text-align:center;line-height:1.25;background:#fff;padding:18px 24px;border-radius:16px;align-self:stretch}
.count{margin-top:18px;font-size:44px;font-weight:800;color:#2b1d00;background:${C.accent};padding:8px 30px;border-radius:30px}
.cta{font-size:56px;font-weight:800;color:#fff;background:${C.primary};padding:18px 44px;border-radius:20px}
.logo{font-size:70px;font-weight:900;color:${C.primary}}
.in{animation:rise .6s both}.d0{animation-delay:.2s}.d1{animation-delay:.8s}.d2{animation-delay:1.4s}.d3{animation-delay:2s}
@keyframes rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
svg *{transform-box:view-box}
.knee{transform-origin:300px 292px;animation:knee 3s ease-in-out 1s infinite}
@keyframes knee{0%,100%{transform:rotate(0)}35%,65%{transform:rotate(-80deg)}}
.shrug{animation:shrug 2s ease-in-out 1s infinite}
@keyframes shrug{0%,100%{transform:translateY(0)}40%,60%{transform:translateY(-22px)}}
.foot{transform-origin:322px 425px;animation:foot 2s ease-in-out 1s infinite}
@keyframes foot{0%,100%{transform:rotate(0)}25%{transform:rotate(-25deg)}75%{transform:rotate(25deg)}}
</style></head><body>${inner}</body></html>`;
}

(async () => {
  // שימוש: node make_video.js [chair|pesach|purim] [קובץ פלט]
  const setName = SETS[process.argv[2]] ? process.argv[2] : 'chair';
  const slides = SETS[setName];
  const outArg = SETS[process.argv[2]] ? process.argv[3] : process.argv[2];
  const out = outArg || path.join(here, '..', setName === 'chair' ? 'סרטון_דוגמה.mp4' : `סרטון_${setName}.mp4`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  let n = 0;
  for (const s of slides) {
    await page.setContent(slideHtml(s), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    for (let f = 0; f < s.dur * FPS; f++) {
      const ms = (f / FPS) * 1000;
      await page.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), ms);
      await page.screenshot({ path: path.join(tmp, String(n++).padStart(5, '0') + '.png') });
    }
  }
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, '%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('נוצר:', out, `(${n} פריימים)`);
})();
