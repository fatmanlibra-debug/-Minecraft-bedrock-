#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
OUT="$PWD/app/build/outputs/apk/debug"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT" "$WORK/classes" "$WORK/dex"
test -f "$JAR"
for tool in aapt2 d8 zipalign apksigner; do test -x "$BT/$tool"; done
VERSION_CODE="$(sed -n 's/^[[:space:]]*versionCode \([0-9]*\).*/\1/p' app/build.gradle)"
VERSION_NAME="$(sed -n "s/^[[:space:]]*versionName '\([^']*\)'.*/\1/p" app/build.gradle)"
test -n "$VERSION_CODE" && test -n "$VERSION_NAME"
sed 's/<manifest /<manifest package="com.stonewake.game" /' app/src/main/AndroidManifest.xml > "$WORK/AndroidManifest.xml"
"$BT/aapt2" compile --dir app/src/main/res -o "$WORK/resources.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$WORK/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 35 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -A app/src/main/assets -o "$WORK/unsigned.apk" "$WORK/resources.zip"
mapfile -d '' sources < <(find app/src/main/java -name '*.java' -print0)
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d "$WORK/classes" "${sources[@]}"
mapfile -d '' classes < <(find "$WORK/classes" -name '*.class' -print0)
"$BT/d8" --lib "$JAR" --min-api 26 --output "$WORK/dex" "${classes[@]}"
(cd "$WORK/dex"; zip -q -0 "$WORK/unsigned.apk" classes*.dex)
"$BT/zipalign" -f -p 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
KEY="$HOME/.android/debug.keystore"
mkdir -p "$(dirname "$KEY")"
if [ ! -f "$KEY" ]; then
  keytool -genkeypair -keystore "$KEY" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
fi
"$BT/apksigner" sign --ks "$KEY" --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out "$OUT/app-debug.apk" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$OUT/app-debug.apk"
"$BT/zipalign" -c -p 4 "$OUT/app-debug.apk"
"$BT/aapt2" dump badging "$OUT/app-debug.apk"
unzip -l "$OUT/app-debug.apk" | grep -E 'classes.dex|assets/index.html'
