# The Usual

**Dusk • Android playtest 0.7** upgrades the playable WebGL 2 renderer in the Android app and browser. The separate Unity prototype is unchanged.

## Try Dusk

- Walk round the card table at sunset. Watch feet, knees, sleeves, moving shadows and reactions. Wave on the roof. If a friend waves back within two seconds, their jacket colour joins yours in a flight of lanterns. A practice partner joins automatically.
- Open the phone icon → Weather. Try Night, then Rain. Walk past the reflections. Visit Coral Bay and Riverlights to see the moving water.
- In Settings, tap the graphics value to cycle between High, Ultra and Battery saver. Ultra doubles the shadow map dimension and raises the pixel cap. Battery saver disables dynamic shadow maps and lowers resolution. Extra motion turns off idle and environmental motion when disabled.
- Try Jam → Add band → Film stage. A second tap on Stop filming ends the clip early. Save video exports a WebM file, including synthesised music. Ask friends before filming. Save before closing Jam. The other recording control keeps a separate WAV. On WebViews without canvas capture and VP8/Opus recording, use Record and Save WAV.

## Try a live performance

1. **On one phone**, tap **Jam → Add band**. These practice partners are simulated. Pick Dhol and alternate Dha and Dhin, or drag across Keys. Your character holds the selected instrument. The practice musicians play in time with your tempo.
2. **With friends**, use the local server setup below and join the same private roof with the 0.7 server and clients. The room has six places in total, shared by musicians and spectators. Open **Jam** from any district or the Riverlights stage. Choose **Join and play** or **Watch & dance**. The screen lists the players and their parts. The host controls tempo.
3. **From the floor**, choose Sway, Bhangra, Bounce or Clap. Send Love, Fire or Encore and look for your name over the stage. Tap **Expand** for a bigger view, then **Shrink** to restore the controls. Drag the stage to turn the camera. **Close-up** follows one musician or dancer, **Next view** changes the subject and **Wide** shows everyone. Tap **Take the stage** to play. Moving to the floor pauses your loop and returning restores it in the same session.
4. **For the best view**, use landscape on a WebGL 2 device. Audio mode keeps the pads and audience controls when 3D is unavailable. The stage is a dedicated concert view, separate from free walking. Your local avatar uses your saved appearance. Friends see the detailed look only if sharing is enabled. The hands animate notes from the selected instrument. Loops for previously selected instruments can still sound as backing tracks.

## First five minutes

- Select **Photo avatar → Choose photo**. Pick a single front-facing portrait. Edit the suggested look and tap **Wear this look**. If the app cannot isolate a face, centre one face in the crop and adjust zoom before retrying.
- Tap **Jam → Starter beat → Record**. Choose **Keys**, slide over several pads and try **Dhol**. Tap the stop timer, then **Replay → Save WAV**. Choose a local folder in the Android picker. A browser requests a download. The last take stays on this device in this app or browser profile, shared by its local users. A new nonempty take replaces it. Clear local data separately in practice and on the connected origin. Exported files stay where you saved them.
- For a band, use the two-device setup below. Musicians tap **Jam → Join and play**. Wait for the player count before starting. Try headphones in the same room. Have one person tap **Starter beat**, another play bass and a third play strings. The host controls tempo. Each musician can switch on **Loop taps** to add taps to their own 16-step loop or tap a step to add or remove the selected sound. **Clear loop** removes your part. Closing Jam leaves the band.
- **Record** captures up to two minutes of instrument events heard on your device. Each phone synthesizes its own mix, including the loops of other participants. Headphones, microphone, chat, metronome and background music are outside the recording. Network delays affect timing, so use loops for steady backing. The server receives note numbers and tempo changes. No audio file leaves the device through the game.
- Visit **Trips → Riverlights → Map**. Tap destinations 1–6 and play at least one pad from the featured instrument at each. The sixth unlocks **River groove** in Jam. Try **Echo wheel** to copy a growing drum phrase and **Pulse pier** to play on time. These challenges and unlocks are local. Stop 7 opens the studio.

## Original trips

- Tap **Trips → Ember Fort → Map → Walk to Brass bells**. After walking, tap **Compose**. Change any squares, tap **Hear mix**, then **Record part**.
- Tap **Next instrument** and record Moon strings and Clay drums. Friends in the same private room can take other parts. After the final part, choose **Walk to stage → Play show → Start the show**. Tap the timer to change cameras.
- Return through **Trips → Rooftop**. Walk towards the Sky terrace and check the far rail for the lantern. The lighthouse and pine are earned in Coral Bay and Pine Pass.
- Try **Map → Walk to Star Thread** in Ember Fort. Trace each edge once. Try Stone Skipper at Coral Bay and Night Slalom at Pine Pass. The daily course is based on the UTC date. After a finish equip your light trail in **Trips → Passport & recordings**.
- With friends in one place, choose **Games → Read the Room → Pass one phone**. Sign in on separate devices for private network play.

## A message to find later

In connected play, choose **Friends → Friends & mail**, open an accepted friend's conversation and select **Hide a letter**. Choose the place, text and delivery time. After the timer ends, your friend opens the thread, taps **Find letter**, then confirms travel. A private room can be created for them if they are alone. Tap the distance clue to walk to the site, then open the letter. The sender can already be offline. The server must be running. A completed concert also unlocks a music postcard button in this thread. These postcards carry 24 note choices and a destination, with no audio or gallery upload.

## Try version 0.7 on Android

1. Install **The_Usual_0.7.apk** on Android 9 or newer. Open **The Usual Dusk**. This separately signed package keeps your 0.6 installation intact. Local photos, progress, accounts stored on a previous laptop and recordings are not transferred automatically. Keep the original installation for your old saves. A recent Android System WebView with WebGL 2 is needed for 3D.
2. Open **Photo avatar → Choose photo**. Pick one well-lit front-facing portrait in JPEG, PNG or WebP format under 10 MB. Drag the preview to rotate it. Adjust the haircut, jaw, clothing and accessories, then tap **Wear this look**. The app processes the picture on this device. Friends see your detailed style only if you enable the sharing checkbox. Manual creation works without a picture.
3. Select **City → Visit Market Square** or tap a numbered destination. Tap a street to walk, steer with the pad, drag to orbit and pinch to zoom. Select **Motor club → Drive** and choose a vehicle. Use **City → Time trial → Race** for the eleven-gate course. Fast travel puts you back on foot. Choose a vehicle at the start if needed.
4. Tap the phone icon for poses, a virtual camera, your home, weather, timed notes, sports and records. Enable **Settings → Music · Market lights** with sound on to hear the instrumental. Use Battery saver on a slower device.
5. Open **Games** for local, pass-and-play or private tables. Practice needs no sign-in. For a real friend on a second phone see the local server steps below. Practice and the connected game have separate storage. Enter the 15-digit code shown under Avatar and tap **Preview code → Wear this look** to transfer your character. Choose your jacket colour separately.

The installable APK uses Android WebView with local assets. If WebGL 2 is unavailable it shows a labelled map with controls. The Unity project has a separate renderer and a smaller feature set. See the [feature audit and phone test](docs/PLAYTEST.md).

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

Install [Node.js 24 LTS](https://nodejs.org/) with a recent patch. In the repository root, beside package.json, run the server. The local server needs no paid account. Run npm ci first to install the locked renderer, face models and chess rules and generate music.

```sh
npm ci
npm start
```

On the laptop, open http://127.0.0.1:8787 or press Play in Unity. For the phone, leave the first terminal open. In another terminal with Android platform tools on the path, run the following command.

```sh
adb reverse tcp:8787 tcp:8787
```

Open Friends in the Unity development build. On the separate Android practice APK, tap Friends → Connect to laptop. Another option is to open http://127.0.0.1:8787 on that phone in Chrome after forwarding. Register a different nickname on each device. One player creates a private roof and shares the eight-character invite. The other enters it. For Jam, leave the table empty. Use the new server and the updated APK or browser for all participants. For multiple USB devices run the reverse command for each device with `adb -s SERIAL reverse tcp:8787 tcp:8787`. Keep the laptop server running. Clean up with `adb reverse --remove tcp:8787`.

The loopback server limits access to your computer and USB forwarded devices. Typing the laptop's Wi-Fi address will not work. The unconfigured Unity release build requires HTTPS for remote accounts. See [the release ladder](docs/RELEASE.md).

## What each folder contains

| Folder | Status |
| --- | --- |
| Unity | C# development client. Rooftop and district, photo picker, appearance code, movement, guest Bluff and Kite Run, account and private table screens, chat, settings and room polling. Needs a real Editor and phone run. |
| server | Single Node process. SQLite accounts, sessions, contacts and mail, private rooms, text chat, reconnect grace, moderation and server-owned deals. |
| public | Browser playtest. WebGL 2 city and rooftop, shared presence, friend inbox, timed delivery, six networked games, shared music and the local activity collection. |
| android | Separate Java WebView playtest for the browser version. Its APK is independent of the Unity build. |
| tests | Security and rules checks for the server, two browser sessions and standalone C# rules tests. |

When connected, open **Friends → Friends & mail** to request a friend by nickname. They can accept and send private messages. Use Refresh to check for new mail. Finish a circuit in the connected game, open the friend’s thread and select **Send … ghost**. They can then tap **Race this replay** even after you leave. Both players need the same running server. No voice chat is included.

## Checks

```sh
npm ci
npm test
npm audit --audit-level=high
npx playwright-core install chromium
npm run test:browser
npm run test:travel
node tests/river.mjs
npm run test:roof
node tests/worlds.mjs
dotnet run --project tests/dotnet/RulesCheck.csproj
```

The last command requires .NET 8. For an existing Chromium executable set CHROME_BIN. Tests use in-memory player data. Run the browser test on an available loopback port 8878. The concert test uses port 8892. Set STAGE_GL=1 for its WebGL camera checks and run npm run test:stage. Daily activity tests use port 8932 and the Riverlights test uses 8934. The roof test uses port 8881 and requires WebGL 2. These checks do not establish Unity rendering quality, device performance or production security.

## Alternative Android practice build

On Linux with JDK 17+, Android SDK platform 36, build tools 36.0.0, Python 3, OpenSSL and zip, set ANDROID_HOME, install Node 24, run npm ci, then run `bash tools/build-playtest.sh`. The result is **build/test/The_Usual_0.7.apk**. Local test signing material lives under private/. Never publish those keys. Version 0.7 uses pk.theusual.game.dusk.playtest. The 0.6 test used pk.theusual.game.explore.playtest. Future updates for the same package require its original private signing key. The source archive omits signing material. Use your own stable signing setup for distribution.

Read [security and privacy](SECURITY.md) before using a hosted server. No real credentials, signing keys or hosted database belong in this repository.


## Test the archive

After building, run `node tests/apk.mjs` with CHROME_BIN, FFmpeg, ffprobe and unzip available. It loads files from inside the APK with the Android asset origin and content policy in Chromium. A test message channel stands in for Android document selection. The test checks both media streams and decodes the file. It does not run Java or test a physical phone.

For a reproducible graphics preview, `node tools/dusk-preview.mjs` exports 240 frames and a game-generated soundtrack to build/preview. This is an offline render at a fixed timestep. It is not a phone frame rate measurement.
