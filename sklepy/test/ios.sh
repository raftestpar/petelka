# Uruchamia grę w symulatorze iPhone'a albo iPada i robi zrzuty: ios.sh "iPhone 17 Pro Max" iphone
PS4="+ \t "; set -ex
mkdir -p wynik; U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=[x for k,v in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in k for x in v if x['name'].startswith(sys.argv[1])]
print(d[-1]['udid'])" "$1")
xcrun simctl boot $U; xcrun simctl bootstatus $U -b
xcrun simctl install $U sklepy/ios/build/Build/Products/Debug-iphonesimulator/Mythjong.app
for j in en pl; do
  xcrun simctl launch --terminate-running-process $U pl.mythjong.game -AppleLanguages "($j)" -AppleLocale $j; sleep 20
  xcrun simctl io $U screenshot wynik/$2-$j.png
done
# Pierwsza plansza, potem ustawienia po ponownym uruchomieniu
K() { SIMCTL_CHILD_TEST_JS="$1" xcrun simctl launch --terminate-running-process $U pl.mythjong.game; sleep 18; xcrun simctl io $U screenshot wynik/$2.png; }
K "document.getElementById('tgraj').click(); document.querySelectorAll('#cells [data-i]').length" $2-plansza
K "document.getElementById('tust').click(); [typeof Most.kopiuj, !!localStorage['mythjong-1'], !!document.getElementById('prywatnosc')].join()" $2-ustawienia
xcrun simctl spawn $U defaults read pl.mythjong.game | head -c 3000 > wynik/$2-zapis.txt || true
