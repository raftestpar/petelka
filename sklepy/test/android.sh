# Uruchamia grę na emulatorze i robi zrzuty kolejnych ekranów
set -ex
mkdir -p wynik; P=pl.mythjong.game; Z() { adb exec-out screencap -p > "wynik/android-$1.png"; }
adb install -r sklepy/android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 25; Z 1-start
# Kliknięcia i odczyty idą przez narzędzia WebView (wersja testowa je włącza)
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node sklepy/test/klik.mjs android || touch wynik/BLAD
adb shell input keyevent BACK; sleep 2; Z 5-wstecz
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 12; Z 6-po-restarcie
adb logcat -d | grep -iE "chromium|AndroidRuntime|mythjong" | tail -80 > wynik/android-log.txt || true
[ ! -e wynik/BLAD ]
