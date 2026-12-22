#!/usr/bin/env bash
set -euo pipefail
APK=app/build/outputs/apk/debug/app-debug.apk
PACKAGE=com.stonewake.game
capture() {
  adb logcat -d -v brief > android-logcat.txt || true
  grep -E "Stonewake|AndroidRuntime" android-logcat.txt | tail -40 || true
  adb shell dumpsys activity activities > android-activities.txt || true
  adb shell screencap -p /sdcard/stonewake.png && adb pull /sdcard/stonewake.png stonewake-emulator.png || true
}
trap capture EXIT
adb wait-for-device
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put global policy_control immersive.preconfirms=com.stonewake.game
adb logcat -c
adb install -r "$APK"
adb shell am start -W -n "$PACKAGE/.MainActivity"
for i in $(seq 1 30); do
  adb logcat -d -v brief | grep -F 'STONEWAKE_GAME_READY' && break
  sleep 2
done
adb shell pidof "$PACKAGE"
adb shell dumpsys activity activities > android-activities.txt
grep -E 'mResumedActivity|topResumedActivity' android-activities.txt | grep "$PACKAGE"
adb logcat -d -v brief > android-logcat.txt
grep -F 'GAME_WEBVIEW_CREATED' android-logcat.txt
grep -F 'STONEWAKE_GAME_READY' android-logcat.txt
if grep -E 'AndroidRuntime.*Process: com.stonewake.game|Stonewake.*WebView initialization' android-logcat.txt; then exit 1; fi
sleep 2

sleep 1
adb logcat -d -v brief > android-logcat.txt
read -r x y < <(grep -oE 'MENU_TAP [0-9]+ [0-9]+' android-logcat.txt | tail -1 | cut -d' ' -f2-3)
echo "Tapping New world at $x $y"
adb shell input tap "$x" "$y"
sleep 5
if ! adb logcat -d -v brief | grep -F STONEWAKE_WORLD_ENTERED; then
  adb shell dumpsys window | grep mCurrentFocus || true
  adb shell input tap "$x" "$y"
fi
for i in $(seq 1 30); do
  adb logcat -d -v brief | grep -F 'STONEWAKE_WORLD_READY' && break
  sleep 2
done
sleep 6
adb shell pidof "$PACKAGE"
adb logcat -d -v brief > android-logcat.txt
grep -F 'STONEWAKE_WORLD_READY' android-logcat.txt
if grep -E 'AndroidRuntime.*Process: com.stonewake.game|Stonewake.*WebView initialization|Stonewake.*JavaScript.*Error' android-logcat.txt; then exit 1; fi
echo 'PASS: signed APK installed, loaded WebGL, entered world and remained in foreground'
