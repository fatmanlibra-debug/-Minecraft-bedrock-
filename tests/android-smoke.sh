#!/usr/bin/env bash
set -euo pipefail
APK=app/build/outputs/apk/debug/app-debug.apk
PACKAGE=com.stonewake.game
capture() {
  adb logcat -d -v brief > android-logcat.txt || true
  adb shell dumpsys activity activities > android-activities.txt || true
  adb shell screencap -p /sdcard/stonewake.png && adb pull /sdcard/stonewake.png stonewake-emulator.png || true
}
trap capture EXIT
adb wait-for-device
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
adb shell uiautomator dump /sdcard/stonewake-ui.xml
adb pull /sdcard/stonewake-ui.xml /tmp/stonewake-ui.xml
adb exec-out screencap -p > /tmp/stonewake-menu.png
python3 -c "import PIL" || python3 -m pip install --quiet Pillow
python3 - <<'PY'
import re,subprocess,xml.etree.ElementTree as ET
for n in ET.parse('/tmp/stonewake-ui.xml').iter('node'):
    if 'New world' in (n.get('text','')+' '+n.get('content-desc','')):
        v=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
        if len(v)==4:
            subprocess.run(['adb','shell','input','tap',str((v[0]+v[2])//2),str((v[1]+v[3])//2)],check=True)
            break
else:
    # WebView may omit its virtual accessibility tree until a screen reader
    # is enabled. Find the actual rendered primary button, not a hardcoded tap.
    from PIL import Image
    im=Image.open('/tmp/stonewake-menu.png').convert('RGB')
    w,h=im.size
    pixels=im.load()
    spans=[]
    for y in range(h):
        start=None
        for x in range(w):
            r,g,b=pixels[x,y]
            match=abs(r-185)<=4 and abs(g-206)<=4 and abs(b-142)<=4
            if match and start is None: start=x
            if not match and start is not None:
                if x-start>=30: spans.append((x-start,y,start,x))
                start=None
    if not spans: raise RuntimeError('Rendered New world button not found')
    n,y,l,r=max(spans)
    print('Tapping rendered New world button:',(l+r)//2,y,flush=True)
    subprocess.run(['adb','shell','input','tap',str((l+r)//2),str(y)],check=True)
PY
for i in $(seq 1 20); do
  adb logcat -d -v brief | grep -F 'STONEWAKE_WORLD_READY' && break
  sleep 2
done
sleep 6
adb shell pidof "$PACKAGE"
adb logcat -d -v brief > android-logcat.txt
grep -F 'STONEWAKE_WORLD_READY' android-logcat.txt
if grep -E 'AndroidRuntime.*Process: com.stonewake.game|Stonewake.*WebView initialization|Stonewake.*JavaScript.*Error' android-logcat.txt; then exit 1; fi
echo 'PASS: signed APK installed, loaded WebGL, entered world and remained in foreground'
