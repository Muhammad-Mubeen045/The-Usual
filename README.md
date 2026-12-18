# The Usual

A private rooftop in Lahore for short games with up to six friends. Version 0.2 adds a 30 × 24 metre deck, orbit camera, upper terrace and Kite Run in both clients. This repository is a development build. No public service or Play Store release is running.

## Try the 3D playtest

On the phone, open **The Usual 3D**. Practice runs offline. Drag the sky to orbit, pinch to zoom, or tap the compass beside Map to reset. Use the left pad to walk, tap open ground, or tap Map and pick a destination. The gold dot is you. The action button changes near each station. Open the photo wall from the front to frame a local picture. Other players cannot see it.

Open **Games → Kite Run** to race for five kites. Follow the arrow and get within 1.25 m of the gold kite. Solo time continues through menus. In private rooms the host starts the race. The server awards one point per kite across the group. Most points wins and equal scores tie. Finishing or ending a race frees the roof for Bluff. Unity uses **Map → Kite Run**.

The phone build uses Android WebView with local assets. If WebGL 2 is unavailable it shows a labelled map with controls. Check the phone’s WebView version and hardware support. The Unity project has its own renderer. See the [feature audit](docs/PLAYTEST.md).

## Start here in Unity Hub

1. Install [Unity Hub](https://unity.com/download) and sign in. In **Installs**, add **Unity 6.3 LTS**, version **6000.3.31f1**. Include **Android Build Support**, **Android SDK & NDK Tools** and **OpenJDK**. If that patch is missing in the list, use the [Editor archive](https://unity.com/releases/editor/archive).
2. Clone the repository or extract the source ZIP. In Hub, choose **Projects → Add → Add project from disk**. Select the **Unity** folder containing Assets, Packages and ProjectSettings.
3. In the Editor, open **Assets/Scenes/Rooftop.unity**. Use a portrait Game view such as 1080 × 2160. Press **Play**. Runtime code builds the roof when Play starts. The scene view has a bootstrap object before Play.
4. Walk with the lower left pad or WASD. Drag on open space to orbit, pinch or scroll to zoom, and tap Map to walk to a landmark or launch Kite Run. Tap the tabletop or **Play Bluff**. Tap a card or throw it upwards. Choose **Call bluff** or **Accept** when another player claims a rank. Settings lets you change the number of practice seats, animation, sound, vibration and graphics.
5. For your first phone build, enable Developer options and USB debugging on the phone. Connect a data cable and accept the device prompt. In **File → Build Profiles**, switch to Android. In **The Usual → Build Android playtest**, the project writes an APK to **Unity/Builds/TheUsualUnity.apk**. Install with the Android SDK platform tools.

```sh
adb devices
adb install -r Unity/Builds/TheUsualUnity.apk
```

Use a unique test passphrase. The Unity player keeps the session in memory. Keep the one-time recovery code private. No account is needed for practice.

## Try two devices locally

Install [Node.js 24 LTS](https://nodejs.org/) with a recent patch. In the repository root, beside package.json, run the server. The local server needs no paid account. Run npm ci first to install the version-locked Three.js renderer.

```sh
npm ci
npm start
```

On the laptop, open http://127.0.0.1:8787 or press Play in Unity. For the phone, leave the first terminal open. In another terminal with Android platform tools on the path, run the following command.

```sh
adb reverse tcp:8787 tcp:8787
```

Open Friends in the Unity development build. On the separate Android practice APK, tap Friends → Connect to laptop. Another option is to open http://127.0.0.1:8787 on that phone in Chrome after forwarding. Register a different nickname on each device. One player creates a private roof and shares the eight-character invite. The other enters it. The host deals. For multiple USB devices run the reverse command for each device with `adb -s SERIAL reverse tcp:8787 tcp:8787`. Keep the laptop server running. Clean up with `adb reverse --remove tcp:8787`.

The loopback server limits access to your computer and USB forwarded devices. Typing the laptop's Wi-Fi address will not work. The unconfigured Unity release build requires HTTPS for remote accounts. See [the release ladder](docs/RELEASE.md).

## What each folder contains

| Folder | Status |
| --- | --- |
| Unity | Main C# client. Procedural 3D scene, six outfits, movement, guest Bluff and Kite Run, account and private table screens, chat, settings and room polling. Needs a real Editor and phone run. |
| server | Single Node process. SQLite accounts and sessions, private rooms, text chat, reconnect grace, moderation and server-owned deals. |
| public | Browser playtest. WebGL 2 rooftop, real-time Kite Run and Bluff using server-sent events and JSON actions, plus the local game collection. |
| android | Separate Java WebView playtest for the browser version. Its APK is independent of the Unity build. |
| tests | Security and rules checks for the server, two browser sessions and standalone C# rules tests. |

The browser and Java playtest include local Thulla, Bluff, High Cut, Night Shift, carrom, Photo Challenger, Edge Shot, table tennis and Truth or Dare. The Unity scene implements Bluff and Kite Run. The photo editor and selfie portraits are local browser features. Additional games and shared photo storage have not shipped.

## Checks

```sh
npm ci
npm test
npm audit --audit-level=high
npx playwright-core install chromium
npm run test:browser
npm run test:roof
dotnet run --project tests/dotnet/RulesCheck.csproj
```

The last command requires .NET 8. For an existing Chromium executable set CHROME_BIN. Tests use in-memory player data. Run the browser test on an available loopback port 8878. The roof test uses port 8881 and requires WebGL 2. These checks do not establish Unity rendering quality, device performance or production security.

## Alternative Android practice build

On Linux with JDK 17+, Android SDK platform 36, build tools 36.0.0, Python 3, OpenSSL and zip, set ANDROID_HOME, install Node 24, run npm ci, then run `bash tools/build-playtest.sh`. The result is **build/test/The_Usual_Rooftop_3D.apk**. Local test signing material lives under private/. Never publish those keys. The 0.2 test APK uses pk.theusual.game.explore.playtest and installs alongside 0.1 with a fresh local profile. Preserve the old app to keep its saved data. Future updates to this ID require the same private signing key.

Read [security and privacy](SECURITY.md) before using a hosted server. No real credentials, signing keys or hosted database belong in this repository.
