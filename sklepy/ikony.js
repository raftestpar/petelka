// Rysuje ikony do obu sklepów akwarelą z gry (sklepy/gra/index.html): node sklepy/ikony.js (wymaga playwright)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const M = __dirname + '/android/app/src/main/res/mipmap-xxxhdpi/', I = __dirname + '/ios/Assets.xcassets/AppIcon.appiconset/';
// plik, bok, skala chatki, tło, chatka, zaokrąglenie
const IKONY = [[M + 'ikona_tlo.png', 432, .6, true, false, 0], [M + 'ikona_przod.png', 432, .6, false, true, 0], [M + 'powitanie.png', 720, 1, false, true, 0], [M + 'ikona.png', 192, .94, true, true, 22], [I + 'ikona.png', 1024, .88, true, true, 0], [__dirname + '/sklep/ikona-512.png', 512, .88, true, true, 0]];
const UCHWYT = 'const hot = window.claude?.hot;', gra = fs.readFileSync(__dirname + '/gra/index.html', 'utf8');
if (gra.split(UCHWYT).length !== 2) throw Error('W pliku gry nie ma miejsca na uchwyt');
const rysuj = ([, bok, skala, tlo, chatka, rog]) => `(async () => {
  await Art.ready; const c = document.createElement('canvas'), k = ${bok} / 100; c.width = c.height = ${bok}; const g = c.getContext('2d', { alpha: ${!tlo || rog > 0} }); g.imageSmoothingQuality = 'high'; g.scale(k, k);
  const S = ${skala}, wys = 80 * S, dol = 50 + 41 * S, Y = u => dol - u * S;
  if (${tlo}) { g.beginPath(); g.roundRect(0, 0, 100, 100, ${rog}); g.clip();
    g.drawImage(Art.farba(${bok}, ${bok}, g => { g.scale(k, k); Art.sky(g, 100, 100, ['#142c3e', '#2b5a69', '#7fa3a0']);
      g.fillStyle = '#f7df8e'; g.beginPath(); g.arc(54, Y(50), 35 * S, 0, 7); g.fill();
      const swierk = (x, H, c) => { g.fillStyle = c; const y = Y(8); for (let i = 0; i < 7; i++) { const u = i / 7, q = H * (.07 + u * .24), Y = y - H + u * H * .92; g.beginPath(); g.moveTo(x, Y - H * .07); g.quadraticCurveTo(x + q * .4, Y + H * .05, x + q, Y + H * .14); g.quadraticCurveTo(x, Y + H * .09, x - q, Y + H * .14); g.quadraticCurveTo(x - q * .4, Y + H * .05, x, Y - H * .07); g.fill(); } };
      swierk(50 - 46 * S, 56 * S, '#1c3a44'); swierk(50 + 45 * S, 60 * S, '#1c3a44'); swierk(50 - 33 * S, 38 * S, '#17313a'); swierk(50 + 35 * S, 42 * S, '#17313a'); if (S < .8) { swierk(50 - 66 * S, 48 * S, '#17313a'); swierk(50 + 66 * S, 46 * S, '#17313a'); }
      g.fillStyle = '#efe9dc'; g.beginPath(); g.moveTo(-5, 105); g.lineTo(-5, Y(9)); g.quadraticCurveTo(25, Y(15), 55, Y(11)); g.quadraticCurveTo(80, Y(8), 105, Y(13)); g.lineTo(105, 105); g.fill();
    }, { ile: 260e3, rozlew: .8, plamy: .22 }), 0, 0, 100, 100); }
  if (${chatka}) { const im = Art.TYTUL.chatka, szer = wys * im.width / im.height; g.drawImage(im, 50 - szer * .5, dol - wys * .985, szer, wys); }
  return c.toDataURL().split(',')[1]; })()`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), plik = path.join(require('os').tmpdir(), 'mythjong-ikony.html');
  fs.writeFileSync(plik, gra.replace(UCHWYT, () => 'window.__do = c => eval(c);\n' + UCHWYT)); await p.goto('file://' + plik);
  for (const i of IKONY) { fs.mkdirSync(path.dirname(i[0]), { recursive: true }); fs.writeFileSync(i[0], Buffer.from(await p.evaluate(x => window.__do(x), rysuj(i)), 'base64')); }
  await b.close();
})();
