// Rysuje ikony do obu sklepów obrazkami z gry: node sklepy/ikony.js /ścieżka/do/źródeł/petelka (wymaga playwright)
const fs = require('fs'), { chromium } = require('playwright'), zr = process.argv[2], src = ['engine.js', 'rysunki.js', 'art.js'].map(f => fs.readFileSync(`${zr}/${f}`, 'utf8')).join('\n');
const M = __dirname + '/android/app/src/main/res/mipmap-xxxhdpi/', I = __dirname + '/ios/Assets.xcassets/AppIcon.appiconset/';
// plik, bok, skala kostki, tło, kostka, zaokrąglenie
const IKONY = [[M + 'ikona_tlo.png', 432, 1, true, false, 0], [M + 'ikona_przod.png', 432, .58, false, true, 0], [M + 'powitanie.png', 720, .98, false, true, 0], [M + 'ikona.png', 192, .95, true, true, 22], [I + 'ikona.png', 1024, .9, true, true, 0], [__dirname + '/sklep/ikona-512.png', 512, .9, true, true, 0]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [plik, bok, skala, tlo, kostka, rog] of IKONY) {
    const png = await p.evaluate(`(async () => { const EN = false; ${src}
      await Art.ready; const c = document.createElement('canvas'), k = ${bok} / 100; c.width = c.height = ${bok}; const g = c.getContext('2d', { alpha: ${!tlo || rog > 0} }); g.scale(k, k);
      if (${tlo}) { g.beginPath(); g.roundRect(0, 0, 100, 100, ${rog}); g.clip(); Art.sky(g, 100, 100, ['#3a1478', '#c42a9a', '#ff9a8a'], .3);
        g.fillStyle = '#ffffff1c'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(50, 50); g.arc(50, 50, 90, i * .5236, i * .5236 + .2618); g.fill(); } }
      if (${kostka}) { g.translate(50, 50); g.scale(${skala}, ${skala}); g.rotate(-.07);
        const box = (o, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(-36 + o, -41 + o, 66, 76, 13); g.fill(); };
        g.strokeStyle = '#2b0f3a'; g.lineWidth = 6; for (let o = 0; o < 9; o += .5) { g.beginPath(); g.roundRect(-36 + o, -41 + o, 66, 76, 13); g.stroke(); }
        for (let o = 9; o > 0; o -= .5) box(o, o > 6 ? '#8a1f8f' : o > 2 ? '#ff5fb0' : '#ffb3dc');
        const v = g.createLinearGradient(0, -40, 0, 36); v.addColorStop(0, '#fffaff'); v.addColorStop(1, '#ffe0f2'); g.fillStyle = v; g.beginPath(); g.roundRect(-36, -41, 66, 76, 13); g.fill();
        Art.motif(g, 0, -3, -3, 62); }
      return c.toDataURL().split(',')[1]; })()`);
    fs.mkdirSync(require('path').dirname(plik), { recursive: true }); fs.writeFileSync(plik, Buffer.from(png, 'base64'));
  }
  await b.close();
})();
