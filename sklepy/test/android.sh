# Uruchamia grę na emulatorze i robi zrzuty kolejnych ekranów
set -ex
mkdir -p wynik; P=pl.mythjong.game; Z() { adb exec-out screencap -p > "wynik/android-$1.png"; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb install -r sklepy/android/app/build/outputs/apk/debug/app-debug.apk
# Świeży emulator jeszcze pracuje w tle, a to zafałszowałoby czasy
sleep 30; adb shell uptime | tee wynik/czasy.txt
adb shell am start -W -n $P/.MainActivity | tee -a wynik/czasy.txt; sleep 20; Z 1-start
# Ten sam start z grafiką emulatora i bez niej pokazuje, czy zwleka gra, czy emulator
node sklepy/test/start.mjs grafika
adb shell "echo '_ --disable-accelerated-2d-canvas' > /data/local/tmp/webview-command-line"
node sklepy/test/start.mjs procesor
adb shell rm /data/local/tmp/webview-command-line
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node sklepy/test/klik.mjs || touch wynik/BLAD
adb shell input keyevent BACK; sleep 3; Z 5-wstecz
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity | tee -a wynik/czasy.txt; sleep 15; Z 6-po-restarcie
adb shell dumpsys activity lastanr | head -30 | tee -a wynik/czasy.txt
# Gra ma od razu mówić językiem telefonu
for j in "de-DE de Datenschutz" "zh-TW zh-Hant 隱私權"; do
  set -- $j; adb shell pm clear $P; adb shell cmd locale set-app-locales $P --locales $1; adb shell am start -W -n $P/.MainActivity; sleep 15
  adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r'); node sklepy/test/jezyk.mjs $2 $3 || touch wynik/BLAD; Z 8-$2
done
[ ! -e wynik/BLAD ]
