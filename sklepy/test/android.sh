# Uruchamia grę na emulatorze i robi zrzuty kolejnych ekranów
set -ex
mkdir -p wynik; P=pl.mythjong.game; Z() { adb exec-out screencap -p > "wynik/android-$1.png"; }
adb root; sleep 3; adb wait-for-device
adb shell settings put secure immersive_mode_confirmations confirmed
adb install -r sklepy/android/app/build/outputs/apk/debug/app-debug.apk
# Świeży emulator jeszcze pracuje w tle, a to zafałszowałoby czasy
sleep 30; adb shell uptime | tee wynik/czasy.txt
adb shell am start -W -n $P/.MainActivity | tee -a wynik/czasy.txt; sleep 20; Z 1-start
node sklepy/test/start.mjs pelna "(() => { const s = JSON.parse(localStorage['mythjong-1']); s.set.fx = false; s.set.calm = true; window.goBack = null; localStorage.setItem('mythjong-1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; })()"; sleep 3
node sklepy/test/start.mjs spokojna
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node sklepy/test/klik.mjs || touch wynik/BLAD
adb shell input keyevent BACK; sleep 3; Z 5-wstecz
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity | tee -a wynik/czasy.txt; sleep 15; Z 6-po-restarcie
adb shell dumpsys activity lastanr | head -30 | tee -a wynik/czasy.txt
adb shell 'for f in /data/anr/anr_*; do [ -e $f ] && grep -A25 "\"main\" prio" $f | head -40; done' >> wynik/czasy.txt || true
[ ! -e wynik/BLAD ]
