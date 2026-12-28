// The proposed look, as one still frame for approval (PLAN.md section 5). Not used by the game.
// node art/still-frame.mjs writes still-frame.svg and still-frame.png (1600×900). It needs Playwright.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const INK = '#1d1430';
const CREAM = '#f6ead0';
const RED = '#c94233';
const YELLOW = '#f0b429';
const SKIN = '#eca984';
const ROSE = '#d9564a';

const font = (name, file) => {
  const data = readFileSync(new URL(`../node_modules/@fontsource/${file}`, import.meta.url)).toString('base64');
  return `@font-face{font-family:'${name}';src:url(data:font/woff2;base64,${data}) format('woff2')}`;
};

/** A printed shape: the colour plate sits a touch off the black plate. */
const p = (d, fill, sw = 6, off = 3) =>
  `<path d="${d}" fill="${fill}" transform="translate(${off},${off * 0.7})"/>` +
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, sw = 4, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const at = (x, y, body, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${body}</g>`;
const word = (text, x, y, size, { fill = CREAM, family = 'Big', rotate = 0, sw = size / 6, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" text-anchor="${anchor}" transform="rotate(${rotate} ${x} ${y})"` +
  ` fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke">${text}</text>`;

// ---------- sky, sea and town ----------
const cloud = (x, y, s) =>
  at(x, y, p('M0 40C-6 12 26 2 46 14C54-22 112-26 128 8C150-12 194 0 190 26C222 22 232 56 204 62L18 64C-12 66-18 44 0 40Z', CREAM, 3, 5), s);

const sky =
  `<rect width="1600" height="640" fill="url(#sky)"/><rect width="1600" height="640" fill="url(#dots)"/>` +
  cloud(90, 150, 1) + cloud(760, 95, 0.75) + cloud(1110, 250, 0.55);

const sea =
  `<rect y="590" width="1600" height="170" fill="#11697c"/>` +
  [[60, 640], [300, 680], [560, 628], [820, 690], [1060, 650], [180, 720], [700, 735]]
    .map(([x, y]) => line(`M${x} ${y}q22-14 44 0t44 0t44 0`, 5, '#8fd3cc')).join('');

const pier =
  `<g opacity=".92">` +
  [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => line(`M${560 + i * 52} 602l${i % 2 ? -8 : 8} 58`, 6)).join('') +
  p('M540 590H1000V606H540Z', '#7a3f55', 4) +
  p('M930 590L944 470H976L990 590Z', CREAM, 4) +
  [486, 516, 546].map((y) => line(`M942 ${y + 22}L978 ${y}`, 9, RED)).join('') +
  p('M936 470L960 436L984 470Z', RED, 4) + line('M960 436V414') + p('M960 414l30 8l-30 9Z', YELLOW, 3) +
  p('M660 590V548Q712 506 764 548V590Z', '#d98a6a', 4) + line('M712 520V496') + p('M712 496l26 7l-26 8Z', RED, 3) +
  `</g>`;

const house = (x, w, h, wall, roof) => {
  let windows = '';
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 2; col++) {
      const wx = x + 22 + col * (w - 76), wy = 760 - h + 26 + row * 62;
      windows += p(`M${wx} ${wy + 10}q16-14 32 0v34h-32Z`, '#f3d37a', 3, 2) + line(`M${wx + 16} ${wy}v44`, 2);
    }
  return p(`M${x} 760V${760 - h}H${x + w}V760Z`, wall, 5) + p(`M${x - 8} ${760 - h}L${x + w / 2} ${760 - h - 52}L${x + w + 8} ${760 - h}Z`, roof, 5) + windows;
};

const town =
  house(1180, 130, 190, '#d77f6f', '#5b3552') + house(1310, 140, 230, '#8fb8a8', '#7a3f55') +
  house(1450, 160, 200, '#e2b45c', '#5b3552') +
  p('M1318 668H1442V700H1318Z', CREAM, 4) + word('CHIPS', 1380, 696, 34, { fill: RED, sw: 3 });

const prom =
  `<rect y="760" width="1600" height="140" fill="#3a2747"/><rect y="760" width="1600" height="140" fill="url(#dots)" opacity=".5"/>` +
  line('M0 760H1600', 7) + [150, 390, 640, 900, 1150, 1420].map((x) => line(`M${x} 768L${x - 60} 900`, 3, '#6d5478')).join('') +
  line('M0 706H1180', 9) + Array.from({ length: 13 }, (_, i) => line(`M${30 + i * 92} 706V760`, 8)).join('');

const lamppost =
  p('M1232 790L1238 440H1252L1258 790Z', '#24403f', 5) + p('M1220 790h50v22h-50Z', '#24403f', 5) +
  line('M1245 470q-40-6-40-34M1245 470q40-6 40-34', 6) +
  p('M1222 440L1214 384H1276L1268 440Z', '#ffe08a', 5) + p('M1206 384q39-44 78 0Z', '#24403f', 5) + p(circle(1245, 340, 8), YELLOW, 4);

const bunting = (() => {
  const pt = (t) => [1010 + 590 * t, (1 - t) ** 2 * 96 + 2 * (1 - t) * t * 250 + t * t * 130];
  let flags = '';
  for (let i = 0; i < 9; i++) {
    const [x1, y1] = pt(0.04 + i * 0.105), [x2, y2] = pt(0.125 + i * 0.105);
    flags += p(`M${x1} ${y1}L${x2} ${y2}L${(x1 + x2) / 2 - 4} ${(y1 + y2) / 2 + 56}Z`, [RED, YELLOW, CREAM][i % 3], 4);
  }
  return line('M1010 96Q1305 250 1600 130', 5) + flags;
})();

// ---------- people (feet at 0,0) ----------
const shoe = (x, flip = 1) => p(`M${x - 16 * flip} -16q${34 * flip}-4 ${42 * flip} 12q${2 * flip} 8 ${-6 * flip} 8H${x - 16 * flip}Z`, '#4a2c2c', 4, 2);

const angryMan =
  shoe(-30, -1) + shoe(26) +
  p('M-46-84L-42-14H-14L-4-70L8-14H38L42-84Z', '#6f7f56', 5) +
  p('M-58-158Q-4-184 52-158Q66-116 46-76Q-2-60-50-76Q-70-116-58-158Z', CREAM, 6) +
  line('M-30-164L-24-74M28-164L22-74', 8, RED) +
  // shaking fist
  p('M46-152Q84-150 92-196L112-190Q108-126 52-122Z', CREAM, 5) + p(circle(104, -208, 18), SKIN, 5) + line('M94-216h20M96-206h20', 3) +
  line('M126-232l16-12M132-208h20M112-240l4-18', 5) +
  p('M-56-150Q-88-122-76-86L-58-90Q-62-116-40-124Z', CREAM, 5) + p(circle(-68, -80, 14), SKIN, 5) +
  // head
  p(circle(-4, -214, 48), SKIN, 6) +
  p(circle(-4, -204, 15), ROSE, 4, 2) +
  line('M-36-240L-14-228M28-240L6-228', 7) + p(circle(-20, -221, 5), INK, 2, 0) + p(circle(12, -221, 5), INK, 2, 0) +
  p('M-30-184Q-4-198 22-184Q12-160-4-160Q-22-160-30-184Z', '#6d1f26', 4) + line('M-22-183Q-4-190 14-183', 5, CREAM) +
  p('M-38-188q20-12 34-2q14-10 34 2q-18 8-34 2q-16 6-34-2Z', '#8a5a3c', 3, 1) +
  // knotted hanky, and the evidence
  p('M-50-240Q-44-276-4-276Q38-276 44-240Q-2-254-50-240Z', CREAM, 5) +
  p(circle(-52, -244, 9), CREAM, 4) + p(circle(46, -244, 9), CREAM, 4) +
  p('M-30-276Q-22-300 4-290Q20-306 30-286Q50-282 36-268Q40-246 30-240Q22-244 24-262Q6-258-4-266Q-8-250-16-252Q-22-256-20-268Q-42-262-30-276Z', '#fff', 4, 1);

const iceCreamLady =
  shoe(-20, -1) + shoe(18) + line('M-20-16V-50M18-16V-50', 14, SKIN) +
  p('M-34-152Q0-166 34-152L62-46Q0-26-62-46Z', '#8d5a9e', 6) +
  [[-30, -80], [6, -108], [32, -66], [-6, -58], [-20, -126], [22, -136]].map(([x, y]) => flat(circle(x, y, 6), CREAM)).join('') +
  p('M-30-146Q-66-134-80-158L-92-144Q-72-108-28-118Z', SKIN, 5) +
  p('M30-146Q58-128 50-100L34-104Q36-122 20-128Z', SKIN, 5) +
  // cornet: the bonus target
  p('M-106-164L-78-164L-92-104Z', '#d99a4e', 5) + line('M-102-152l20 14M-84-152l-14 18', 2) +
  p('M-112-166Q-116-190-96-192Q-98-214-82-208Q-64-192-74-180Q-66-164-80-164Z', '#f5b8c4', 5) + line('M-82-206l12-24', 7, '#6b4030') +
  p(circle(0, -198, 40), SKIN, 6) + p(circle(-6, -190, 11), ROSE, 3, 2) +
  p(oval(-18, -208, 9, 11), '#fff', 4, 0) + p(oval(12, -208, 9, 11), '#fff', 4, 0) + flat(circle(-20, -208, 4), INK) + flat(circle(10, -208, 4), INK) +
  line('M-30-226q10-10 22-3M2-229q14-8 24 4', 4) + p(oval(-4, -170, 9, 12), '#6d1f26', 4, 0) +
  p('M-76-228Q-40-250 0-250Q44-250 78-226Q40-216 0-222Q-44-214-76-228Z', YELLOW, 6) +
  p('M-38-232Q-36-280 2-280Q40-280 38-234Q0-222-38-232Z', YELLOW, 6) + line('M-36-242Q0-232 37-244', 11, RED);

const sunbather =
  // deckchair: back legs, striped canvas sling, then the front frame
  line('M22 -92L112 2M-86 2L-6 -64', 13, '#8a5a3c') +
  p('M42-206L104-190L30-48L-70-44L-64-72L-4-78Z', CREAM, 6) +
  flat('M55-202L71-198L5-78L-10-78Z', '#2f7fa0') + flat('M84-196L98-192L30-58L16-49L4-50Z', '#2f7fa0') +
  line('M42-206L104-190L30-48L-70-44L-64-72L-4-78Z', 6) +
  line('M106 -200L-30 4M36 -214L112 -194', 13, '#8a5a3c') +
  // legs, stretched out
  p('M-26-84Q-70-106-96-78L-118-10L-96-6L-70-62Q-46-56-20-58Z', SKIN, 5) + p('M-122-14q-22 4-24 16h50l2-12Z', SKIN, 4) +
  // stripy bathing suit
  p('M-4-132Q32-148 46-118Q56-76 22-58Q-18-50-32-72Q-34-112-4-132Z', CREAM, 6) +
  line('M-20-112L42-124M-28-92L46-102M-26-72L36-80', 10, RED) +
  p('M-18-112Q-52-112-70-82L-54-72Q-38-92-14-90Z', SKIN, 5) +
  p(circle(28, -172, 32), SKIN, 6) + p(circle(18, -166, 10), ROSE, 3, 2) +
  line('M6-182q8 7 16 0M30-184q8 7 16 0', 4) + p('M0-152q14-12 24-2q12-8 24 4q-14 8-24 2q-12 6-24-4Z', '#8a5a3c', 3, 1) +
  p('M2-198Q16-224 48-210Q62-200 60-184Q36-204 2-198Z', CREAM, 5);

// ---------- Geoff (middle of his body at 0,0) ----------
const foot = (d) => p(d, '#e8862b', 6, 2);
const geoff =
  // far wing
  p('M-26-42Q-78-150-172-170Q-154-146-166-134Q-142-128-150-108Q-120-104-122-86Q-92-70-70-30Z', '#8494ab', 8) +
  // tail
  p('M-104-6L-182-34L-166-8L-190 12L-106 40Z', '#fff', 8) + line('M-180-32l26 12M-186 12l28 2', 7) +
  // one leg down, one cocked
  line('M-6 68L-20 104', 11, '#e8862b') + foot('M-24 98L-62 116L-40 118L-44 132L-22 120L-10 132L-10 100Z') +
  line('M40 66L66 82L52 100', 11, '#e8862b') + foot('M56 94L18 92L34 104L22 116L46 112L50 126L64 100Z') +
  // body and head in one, well fed
  p('M-124 6C-112-46-42-62 10-58C30-64 40-84 44-104C52-146 130-152 146-106C158-76 148-52 140-34C158 22 106 86 20 86C-60 88-116 52-124 6Z', '#fff', 10) +
  flat('M-104 30C-60 74 60 82 132 34C110 84-50 100-104 30Z', '#dfe4ea') +
  // face: half-lidded and pleased with himself
  p(oval(108, -104, 17, 15), '#fff', 5, 0) + flat(circle(114, -100, 7), INK) +
  p('M89-108Q108-124 128-108Q108-102 89-108Z', '#dfe4ea', 5, 0) + line('M84-128Q108-142 132-124', 7) +
  p('M138-96Q176-102 208-78Q214-66 204-54Q200-68 188-68Q162-62 138-64Z', YELLOW, 6) +
  p(circle(188, -76, 6), RED, 2, 1) + line('M138-78Q166-78 190-72', 4) + line('M134-70q4 12 16 12', 4) +
  // near wing
  p('M-10-20Q-20-116-118-150Q-104-124-124-116Q-100-100-118-84Q-92-76-100-58Q-72-50-72-30Q-30 30 34 6Q30-20-10-20Z', '#aab8cc', 9) +
  p('M-118-150Q-104-124-124-116Q-104-106-90-108Q-86-134-118-150Z', INK, 4, 0) +
  line('M-72-84Q-40-60-30-30M-52-100Q-18-70-10-34', 4);

// ---------- the poo, the marker and the words ----------
const poo = (x, y) =>
  line(`M${x - 24} ${y - 78}v34M${x} ${y - 96}v44M${x + 24} ${y - 70}v30`, 6, CREAM) +
  p(`M${x} ${y - 46}C${x + 8} ${y - 24} ${x + 27} ${y - 12} ${x + 26} ${y + 7}C${x + 26} ${y + 40} ${x - 26} ${y + 40} ${x - 26} ${y + 7}C${x - 27} ${y - 12} ${x - 8} ${y - 24} ${x} ${y - 46}Z`, '#fff', 10, 1) +
  line(`M${x - 13} ${y + 6}q2 14 14 17`, 5, '#c5cbd4');

const marker = (x, y) =>
  `<g fill="none"><ellipse cx="${x}" cy="${y}" rx="66" ry="21" stroke="${INK}" stroke-width="20"/>` +
  `<ellipse cx="${x}" cy="${y}" rx="66" ry="21" stroke="#ff5a46" stroke-width="10"/></g>` +
  line(`M${x - 98} ${y - 8}l20 6M${x + 98} ${y - 8}l-20 6M${x} ${y - 50}v16`, 7, CREAM);

const bubble = (x, y, w, h, tailX, tailY, text, size) =>
  p(`M${x - w / 2} ${y}C${x - w / 2} ${y - h} ${x + w / 2} ${y - h} ${x + w / 2} ${y}C${x + w / 2} ${y + h * 0.7} ${x + 10} ${y + h * 0.8} ${x - 6} ${y + h * 0.6}L${tailX} ${tailY}L${x - 46} ${y + h * 0.52}C${x - w / 2 + 10} ${y + h * 0.4} ${x - w / 2} ${y + h * 0.2} ${x - w / 2} ${y}Z`, CREAM, 5) +
  `<text x="${x}" y="${y + size * 0.33}" font-family="Hand" font-size="${size}" text-anchor="middle" fill="${INK}">${text}</text>`;

const splat = (x, y) =>
  p(`M${x - 50} ${y}q6-20 26-10q2-24 22-10q16-20 24 4q30-6 24 12q18 8-8 12q-12 14-30 4q-18 12-32 0q-28 8-26-12Z`, '#fff', 4, 1);

const hud =
  word('2450', 62, 120, 84, { anchor: 'start' }) + word('3 in a row!', 68, 170, 38, { fill: YELLOW, anchor: 'start', rotate: -3 }) +
  word('THE PIER', 800, 84, 46) + p('M640 104H960V120H640Z', CREAM, 4, 0) + flat('M643 107H838V117H643Z', YELLOW) +
  [0, 1, 2, 3, 4].map((i) => {
    const x = 1270 + i * 58;
    return p(`M${x} 48C${x + 5} 62 ${x + 20} 70 ${x + 20} 86C${x + 20} 114 ${x - 20} 114 ${x - 20} 86C${x - 20} 70 ${x - 5} 62 ${x} 48Z`, i < 3 ? '#fff' : '#3a7f8f', 6, 1);
  }).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<defs>
<style>${font('Big', 'luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')}${font('Hand', 'caveat-brush/files/caveat-brush-latin-400-normal.woff2')}</style>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c7f9c"/><stop offset=".7" stop-color="#2aaeb2"/><stop offset="1" stop-color="#f2c88f"/></linearGradient>
<pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3" cy="3" r="2" fill="${INK}" opacity=".09"/></pattern>
<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .1  .9 .9 0 0 -.62"/></filter>
<clipPath id="card"><rect x="22" y="22" width="1556" height="856" rx="10"/></clipPath>
</defs>
<rect width="1600" height="900" fill="${CREAM}"/>
<g clip-path="url(#card)">
<g filter="url(#ink)">
${sky}${sea}${pier}${town}${prom}${bunting}${lamppost}
${marker(800, 838)}
${at(205, 838, angryMan)}
${at(800, 838, iceCreamLady)}
${at(1060, 840, sunbather)}
${poo(440, 590)}
${at(430, 360, geoff)}
${splat(348, 842)}
</g>
${bubble(146, 462, 170, 86, 190, 546, 'Oi!!', 70)}
${bubble(980, 530, 340, 90, 862, 622, 'Well, I never!', 52)}
${hud}
</g>
<rect x="22" y="22" width="1556" height="856" rx="10" fill="none" stroke="${INK}" stroke-width="5"/>
<rect width="1600" height="900" filter="url(#grain)" opacity=".55"/>
</svg>`;

writeFileSync(new URL('still-frame.svg', import.meta.url), svg);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.setContent(`<style>body{margin:0}</style>${svg}`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('still-frame.png', import.meta.url).pathname });
await browser.close();
