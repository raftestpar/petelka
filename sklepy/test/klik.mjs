// Sprawdza grę w prawdziwym WebView przez protokół DevTools: node klik.mjs
import fs from 'node:fs'; import { execSync } from 'node:child_process'; import assert from 'node:assert';
const cel = (await (await fetch('http://localhost:9222/json')).json()).find(t => t.type === 'page');
const ws = new WebSocket(cel.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const czeka = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); czeka.get(m.id)?.(m); };
const js = kod => new Promise((ok, zle) => { czeka.set(++id, m => m.result?.exceptionDetails ? zle(Error(JSON.stringify(m.result.exceptionDetails))) : ok(m.result.result.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: kod, returnByValue: true, awaitPromise: true, userGesture: true } })); });
const spij = s => new Promise(r => setTimeout(r, s * 1e3)), zrzut = n => fs.writeFileSync(`wynik/android-${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 1e8 }));
console.log(await js(`JSON.stringify({ua: navigator.userAgent, lang: navigator.language, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, gora: getComputedStyle(document.body).paddingTop})`));
console.log('CZASY', await js(`new Promise(ok => { let n = 0, t0 = performance.now(); const k = () => performance.now() - t0 > 3000 ? ok(JSON.stringify({ wczytanie: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd), klatki: Math.round(n / 3) })) : (n++, requestAnimationFrame(k)); k(); })`));
assert.equal(await js(`typeof Most.udostepnij`), 'function');
assert.equal(await js(`document.getElementById('prywatnosc').textContent.length > 5`), true);
await js(`document.getElementById('tgraj').click()`); await spij(6); zrzut('2-samouczek');
assert.ok(await js(`document.querySelectorAll('#cells [data-i]').length`) > 0, 'brak kostek');
const zapis = await js(`localStorage['mythjong-1']`); assert.ok(zapis, 'brak zapisu');
await js(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.getElementById('wstecz').click(); document.getElementById('dom').click(); document.getElementById('tust').click()`); await spij(3); zrzut('3-ustawienia');
// Link do pojedynku nie może prowadzić na adres wewnętrzny
await js(`navigator.clipboard.writeText(location.origin + '/#duch7=x')`);
await js(`document.getElementById('setclose').click(); document.getElementById('tmapa').click()`); await spij(3); zrzut('4-mapa');
await js(`localStorage['mythjong-lang'] = 'pl'; setTimeout(() => location.reload(), 50)`); await spij(8);
assert.equal(await js(`document.documentElement.lang + document.title`), 'plMythjong');
// Opinia o grze otwiera się w aplikacji pocztowej prawdziwym przyciskiem, a hindi daje najdłuższy odnośnik
await js(`localStorage['mythjong-lang'] = 'hi'; setTimeout(() => location.reload(), 50)`); await spij(8);
await js(`document.getElementById('tust').click(); document.getElementById('opinia').click()`); await spij(2); zrzut('7-opinia');
assert.equal(await js(`document.getElementById('dopin').open && document.getElementById('opinadres').textContent`), 'bridgeburnersgames@gmail.com');
await js(`document.getElementById('opingo').click()`); await spij(6); zrzut('7-poczta');
const okno = execSync('adb shell "dumpsys activity activities | grep -i topResumed"').toString(); console.log('POCZTA', okno);
assert.ok(!okno.includes('pl.mythjong.game'), 'list się nie otworzył');
console.log('OK'); process.exit();
