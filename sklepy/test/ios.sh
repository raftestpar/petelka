# Uruchamia grę w symulatorze iPhone'a albo iPada i zapisuje obraz z samej gry: ios.sh "iPhone Pro Max" iphone
PS4="+ \t "; set -ex
NAZWA=$2; mkdir -p wynik; U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=[x for k,v in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in k for x in v if all(s in x['name'] for s in sys.argv[1].split())]
print('SYMULATOR', d[-1]['name'], file=sys.stderr); print(d[-1]['udid'])" "$1")
xcrun simctl boot $U; xcrun simctl bootstatus $U -b > /dev/null
xcrun simctl install $U sklepy/ios/build/Build/Products/Debug-iphonesimulator/Mythjong.app
D=$(xcrun simctl get_app_container $U pl.mythjong.game data)
K() {
  rm -f "$D"/Documents/test.*
  SIMCTL_CHILD_TEST_JS="$3" xcrun simctl launch --terminate-running-process $U pl.mythjong.game -AppleLanguages "($2)" -AppleLocale $2
  for i in $(seq 40); do [ -s "$D/Documents/test.png" ] && break; sleep 2; done
  sleep 1; cp "$D/Documents/test.png" wynik/$1.png; echo "WYNIK $1: $(cat "$D/Documents/test.txt")"
}
STAN="[navigator.language, document.documentElement.lang, innerWidth + 'x' + innerHeight, 'gora ' + getComputedStyle(document.querySelector('.screen')).paddingTop, typeof Most.kopiuj, 'zapis ' + !!localStorage['mythjong-1']].join()"
K $NAZWA-1-en en "$STAN"
K $NAZWA-2-pl pl "$STAN"
K $NAZWA-3-plansza pl "document.getElementById('tgraj').click(); 'kostki ' + document.querySelectorAll('#cells [data-i]').length"
K $NAZWA-4-ustawienia pl "document.getElementById('tust').click(); 'prywatnosc ' + !!document.getElementById('prywatnosc')"
K $NAZWA-5-chinski zh-Hant "document.getElementById('tust').click(); document.documentElement.lang + ' ' + document.getElementById('prywatnosc').textContent"
K $NAZWA-6-opinia hi "document.getElementById('tust').click(); document.getElementById('opinia').click(); 'poczta ' + typeof window.Most?.otworz + ' ' + document.getElementById('opinadres').textContent"
# Dźwięk: gra po pierwszym stuknięciu i wraca po wyjściu z gry. Symulator nie ma przełącznika wyciszenia
rm -f "$D"/Documents/test.*
SIMCTL_CHILD_TEST_JS="new Promise(ok => { const w = ms => new Promise(r => setTimeout(r, ms)), l = []; document.getElementById('tgraj').click(); document.addEventListener('visibilitychange', async () => { l.push((document.hidden ? 'ukryta ' : 'widoczna ') + Most.dzwiek()); if (!document.hidden) { await w(3000); l.push('po powrocie ' + Most.dzwiek()); await w(2000); l.push('na koniec ' + Most.dzwiek()); ok(l.join(' | ')); } }); w(3000).then(() => l.push('start ' + Most.dzwiek())); w(200000).then(() => ok('bez powrotu ' + l.join(' | '))); })" xcrun simctl launch --terminate-running-process $U pl.mythjong.game -AppleLanguages "(pl)"
sleep 20; xcrun simctl launch $U com.apple.Preferences; sleep 8; xcrun simctl launch $U pl.mythjong.game
for i in $(seq 120); do [ -s "$D/Documents/test.txt" ] && break; sleep 2; done
echo "WYNIK $NAZWA-7-dzwiek: $(cat "$D/Documents/test.txt")"; grep -q 'na koniec running' "$D/Documents/test.txt"
# Druga kopia zapisu w ustawieniach aplikacji
sleep 5; plutil -p "$D/Library/Preferences/pl.mythjong.game.plist" | cut -c1-160 | sed 's/^/WYNIK kopia /' | tee kopia.txt; grep -q 'mythjong-1' kopia.txt
