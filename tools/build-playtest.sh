#!/usr/bin/env bash
# Build a locally signed playtest APK with Android SDK command-line tools.
set -euo pipefail
cd "$(dirname "$0")/.."
platform="${ANDROID_PLATFORM_JAR:-${ANDROID_HOME:-}/platforms/android-36/android.jar}"
tools="${ANDROID_BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/36.0.0}"
node tools/vendor.mjs
src=android/app/src
out=build/test
mkdir -p build private
tmp="$(mktemp -d build/compiled.XXXXXX)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" "$out"
# Match the debug variant. Only loopback cleartext is allowed.
python3 - "$tmp" <<'PY'
from pathlib import Path
from sys import argv
manifest=Path('android/app/src/main/AndroidManifest.xml').read_text()
manifest=manifest.replace('<manifest ', '<manifest package="pk.theusual.game.explore.playtest" android:versionName="0.2.0" android:versionCode="2" ')
manifest=manifest.replace('<application ', '<application android:debuggable="false" android:networkSecurityConfig="@xml/local_test" ')
manifest=manifest.replace('android:label="The Usual"', 'android:label="The Usual 3D"')
Path(argv[1],'AndroidManifest.xml').write_text(manifest)
PY
"$tools/aapt2" compile --dir "$src/main/res" -o "$tmp/resources.zip"
"$tools/aapt2" compile --dir "$src/debug/res" -o "$tmp/debug.zip"
"$tools/aapt2" link -o "$tmp/app.apk" -I "$platform" --manifest "$tmp/AndroidManifest.xml" \
  --min-sdk-version 28 --target-sdk-version 36 -A public "$tmp/resources.zip" "$tmp/debug.zip"
sourceFile="$src/main/java/pk/theusual/game/MainActivity.java"
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -1.8 -proc:none -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$tmp/classes" "$sourceFile"
else
  javac --release 17 -classpath "$platform" -d "$tmp/classes" "$sourceFile"
fi
"$tools/d8" --min-api 28 --lib "$platform" --output "$tmp" "$tmp"/classes/pk/theusual/game/*.class
zip -qj "$tmp/app.apk" "$tmp/classes.dex"
"$tools/zipalign" -f 4 "$tmp/app.apk" "$tmp/aligned.apk"
umask 077
key=private/playtest.p12
if [[ ! -f "$key" ]]; then
  openssl rand -hex 32 > private/test.pass
  keytool -genkeypair -storetype PKCS12 -keystore "$key" -alias playtest \
    -storepass:file private/test.pass -keyalg RSA -keysize 3072 -validity 730 -dname 'CN=The Usual Local Playtest'
fi
"$tools/apksigner" sign --ks "$key" --ks-pass file:private/test.pass --out "$out/The_Usual_Rooftop_3D.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$out/The_Usual_Rooftop_3D.apk"
"$tools/zipalign" -c 4 "$out/The_Usual_Rooftop_3D.apk"
