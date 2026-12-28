// Sprawdza, czy gra w WebView przyjęła język telefonu: node jezyk.mjs de "Datenschutz"
import assert from 'node:assert';
const [, , jezyk, polityka] = process.argv, cel = (await (await fetch('http://localhost:9222/json')).json()).find(t => t.type === 'page');
const ws = new WebSocket(cel.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
const w = await new Promise(r => { ws.onmessage = e => r(JSON.parse(e.data).result.result.value); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `JSON.stringify([document.documentElement.lang, document.getElementById('prywatnosc').textContent, navigator.languages])` } })); });
console.log('JEZYK', w); const [l, p] = JSON.parse(w); assert.equal(l, jezyk); assert.ok(p.includes(polityka)); process.exit();
