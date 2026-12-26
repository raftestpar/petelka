// Śledzi, kiedy po starcie gra jest gotowa, a kiedy naprawdę widać ją na ekranie: node start.mjs nazwa
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const P = 'pl.mythjong.game', sh = c => execSync(c, { maxBuffer: 1e8 }), n = process.argv[2], spij = s => new Promise(r => setTimeout(r, s * 1e3));
sh(`adb shell am force-stop ${P}`); const t0 = Date.now(); sh(`adb shell am start -W -n ${P}/.MainActivity`);
const js = async kod => { try {
  sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${String(sh(`adb shell pidof ${P}`)).trim()}`);
  const c = (await (await fetch('http://localhost:9222/json', { signal: AbortSignal.timeout(4000) })).json())[0], w = new WebSocket(c.webSocketDebuggerUrl);
  const o = await new Promise((ok, zle) => { setTimeout(() => ok('brak odpowiedzi'), 5000); w.onerror = zle; w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: kod, returnByValue: true } })); w.onmessage = e => ok(JSON.parse(e.data).result.result.value); }); w.close(); return o; } catch (e) { return String(e); } };
for (const s of [3, 6, 10, 15, 22, 32, 45]) {
  await spij(Math.max(0, s - (Date.now() - t0) / 1e3)); const kiedy = ((Date.now() - t0) / 1e3).toFixed(1);
  fs.writeFileSync(`wynik/start-${n}-${String(s).padStart(2, '0')}.png`, sh('adb exec-out screencap -p'));
  console.log('START', n, kiedy, await js(`JSON.stringify([document.getElementById('tytul').hidden, document.visibilityState, Math.round(performance.now())])`));
}
await js(process.argv[3] || '1'); process.exit();
