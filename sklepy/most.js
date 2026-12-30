// Łączy grę z telefonem w wersjach do Google Play i App Store. Aplikacja wkleja ten plik na koniec strony.
// Telefon daje obiekt Most: udostepnij(tekst), kopiuj(tekst), otworz(adres), a na iPhonie też drgaj(ms).
{
  const STRONA = 'https://raftestpar.github.io/petelka/', jezyk = document.documentElement.lang;
  const POLITYKA = { pl: 'Polityka prywatności', de: 'Datenschutzerklärung', es: 'Política de privacidad', fr: 'Politique de confidentialité', it: 'Informativa sulla privacy', 'pt-BR': 'Política de privacidade', 'zh-Hans': '隐私政策', 'zh-Hant': '隱私權政策', hi: 'गोपनीयता नीति' };
  // Link do pojedynku ma prowadzić na stronę gry, a nie na wewnętrzny adres aplikacji
  const link = t => String(t).replaceAll(location.origin + '/', STRONA);
  const daj = (n, value) => Object.defineProperty(navigator, n, { value, configurable: true });
  daj('share', async ({ text = '', url = '' }) => { Most.udostepnij(link([text, url].filter(Boolean).join('\n'))); });
  daj('clipboard', { writeText: async t => { Most.kopiuj(link(t)); } });
  if (Most.drgaj) daj('vibrate', p => { Most.drgaj([].concat(p)[0] || 0); return true; });
  // iPhone zatrzymuje dźwięk po wyjściu z gry, telefonie albo budziku i sam go nie wznawia. Gra zna tylko stan „suspended”, a iPhone ma też „interrupted”
  if (Most.drgaj && window.AudioContext) {
    const zrodla = [], wznow = () => { if (!document.hidden) for (const z of zrodla) if (z.state !== 'running' && z.state !== 'closed') z.resume().catch(() => {}); };
    window.AudioContext = class extends AudioContext { constructor(...a) { super(...a); zrodla.push(this); } };
    for (const n of ['touchend', 'click']) addEventListener(n, wznow, { capture: true, passive: true });
    for (const n of ['pageshow', 'focus']) addEventListener(n, wznow);
    document.addEventListener('visibilitychange', wznow);
    Most.dzwiek = () => zrodla.map(z => z.state + ' ' + z.currentTime.toFixed(1)).join();
  }
  // Wysokie okna, na przykład ustawienia, nie wchodzą pod aparat ani pod pasek na dole
  const styl = document.createElement('style');
  styl.textContent = 'dialog{max-height:calc(100dvh - 2 * max(8px, env(safe-area-inset-top), env(safe-area-inset-bottom)))}';
  document.head.append(styl);
  // Oba sklepy wymagają polityki prywatności także w samej grze. Strona jest po polsku i po angielsku
  const b = document.createElement('button');
  b.className = 'row'; b.id = 'prywatnosc'; b.textContent = POLITYKA[jezyk] || 'Privacy policy';
  b.onclick = () => Most.otworz(STRONA + (jezyk === 'pl' ? 'prywatnosc.html' : 'privacy.html'));
  document.getElementById('setclose').before(b);
  // Ekran powitalny aplikacji znika dopiero, gdy grę naprawdę widać
  if (Most.gotowe) {
    const widac = () => ['tytul', 'home', 'play'].some(id => !document.getElementById(id).hidden);
    const pytaj = setInterval(() => { if (!widac()) return; clearInterval(pytaj); requestAnimationFrame(() => requestAnimationFrame(() => Most.gotowe())); }, 50);
  }
}
