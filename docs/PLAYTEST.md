# The Usual 0.7 • What you can actually play

The Android playtest and the web client share one game. The Unity folder contains a separate, earlier native prototype. Both can talk to the local server for the base activities. Unity does not support trips, prediction rounds or new social tools. Use a separate room for Unity. Use two copies of the web client or Android playtest for the full social feature set.

## Dusk phone checks

1. Leave the 0.6 installation on the phone. Install 0.7, open The Usual Dusk in airplane mode and walk around the table. Compare High and Battery saver on the same phone. Rotate and pinch while walking. Check that the nameplates follow the characters.
2. Turn on rain and change time. Check the deck, foot shadows, foliage and lanterns. Switch on Battery saver, turn off Extra motion and repeat. Rotate between portrait and landscape. Run a ten-minute session and check heat and dropped frames before recommending Ultra for that model.
3. Wave together in a connected room. Try one wave alone, two within two seconds and another after twelve seconds. Confirm another room receives no lanterns.
4. Play a practice concert. Film five seconds and export to local storage. Play back the file. Cancel the picker once and retry. Check the clip contains the stage and synthetic instruments only. Verify that Record and Save WAV still work. Repeat with friends and check the recording indicator.
5. Close and reopen the app. Confirm that the video is gone from the session and any exported copy stays in the location you selected. Check the last WAV, a photo and your settings.

| Activity | Android playtest and browser | Unity project |
| --- | --- | --- |
| Riverlights | 240 × 240 m festival district with nine stops, two solo rhythm games and a six-instrument hunt | No festival |
| Live stage | Animated 3D performers, spectators, dance moves, camera controls and practice musicians. WebGL 2 required for the 3D scene | No live stage |
| Jam | Solo or 2–6 private players. Six banks, eight sounds per bank, per-player loops, shared tempo and local WAV and short WebM stage export | No Jam |
| Trips | Three additional 64 × 64 m walkable destinations with 15 landmarks and guided routes. Coral Bay, Pine Pass and Ember Fort are fictional settings | No trips |
| Music | Three instruments per trip. Solo or shared room composition, stage effects, saved notes, music postcards and souvenirs on the rooftop railing | No music editor |
| Read the Room | Two to six private players or pass a single phone. One question per participant. Choices revealed together | No prediction game |
| Time and place | Timed letters at in-game landmarks, friend meet shortcuts, chat mute for the current visit, presence choices, pause friend requests and unblock | No inbox |
| Daily games | Wind-adjusted target throws, gate slalom and one-stroke star puzzles. Local records and optional movement trails | No daily games |
| Explore | 30 × 24 m rooftop, elevated terrace, a separate 200 × 200 m district with 12 marked destinations, navigation, orbit, zoom and weather | Rooftop, terrace, district and landmark travel |
| Character | One-face landmark detection, approximate colour and shape matching, 15 editable properties and a separate jacket colour. Optional appearance sharing | Simpler Android colour suggestions and a 15-digit code. Displays shared looks. The local style stays on the Unity device |
| Rooms | Two to six players, text and bubbles, poses, optional high five near a friend, host controls, reporting and blocking | Basic rooms, walking, waves, chat and moderation |
| Friends | Requests and acceptance, presence for connected web clients, invites, mail, time capsules and ghost challenges. Check with Refresh | No inbox |
| Bluff and Kite Run | Solo practice and private rooms for two to six | Solo practice and private rooms |
| Chess, Ludo and dominoes | Live private boards and pass-and-play. Chess needs two players. Ludo and dominoes support two to four | No native boards |
| Local collection | Thulla, High Cut, Night Shift, Pass Bluff, carrom, Photo Challenger, Edge Shot, table tennis, Truth or Dare and gallery wall | No additional playable tables |
| Sports | Short solo cricket, penalty kicks, hoops, badminton, fishing and pocket pool activities. Local records | No sports activities |
| Street circuit | Bicycle, motorbike and city car, 11 gates, best run per vehicle and optional replay sharing. Replays use sampled game coordinates and client times | No driving challenge |
| Personal spaces | Apartment with movable furniture, camera album, cinema slideshow, saved time capsules and weather. These are local to this device and game origin | No editor or album |
| Release readiness | Signed test APK. Backend requires a running server. No public service | Needs an Editor build and device run |

## Journeys acceptance test

1. Start offline. Enter each trip using the top left button. Check that music cues, chat labels and buttons are readable on both a small portrait phone and in landscape. Set Extra motion off and verify that the camera does not orbit by itself.
2. Split a private room between two places. Confirm that the person at the other destination disappears from the scene and can still chat. Use Friends → Meet to travel to their area. Have both players edit the same instrument. The second save must prompt a reload rather than erase the first edit.
3. Have two friends record different parts of one song. The third part unlocks a show. Both players should have the destination open in the foreground, outside a menu. Check the 20-second display, the saved tune and a souvenir on the roof. Timing is approximate across networks. Each new show replaces that location’s previous device recording.
4. Try one daily challenge in each place. Check XP, equip a trail and turn off Extra motion. Check no duplicate score is awarded for leaving early.
5. Send a song, a hidden note and a timed note. Verify the correct friend can only see a clue until their avatar reaches the landmark. Repeat after a server restart. Check request controls, hidden presence and unblocking. On a shared phone clear local data separately.
6. Play Read the Room on two devices. Ask one participant to stop halfway. The host must be able to end the round. Play one pass-and-play round, verifying that the handoff hides the last answer. A shared phone relies on players respecting the handoff.
7. Let a friend start their own activity. Record whether they choose a new song, a rematch or hiding another letter without being prompted. This is the key design test before enlarging the map again.

## Base game regression test

1. **Minutes 0–2.** Launch offline. Make a character in Photo avatar, rotate, change one feature and tap Wear this look. Relaunch. Check that the style persists and sharing is off on a fresh profile. Try a landscape photo with no face and recover using manual editing.
2. **Minutes 2–4.** Visit Market Square. Use the phone camera, open My home and move a piece of furniture. Save, leave and reopen. Check the newest picture and saved layout. Change weather. Check that a second phone cannot see your local pictures.
3. **Minutes 4–6.** Choose City → Time trial. Open Race, choose a vehicle and start. Follow all eleven gates. Repeat and look for your best run. Try turning around at a missed gate. Watch for poor camera angles and stalls.
4. **Minutes 6–8.** With two clients on the same server, add a friend by exact nickname. Send a one-minute note. Verify the recipient sees a sealed entry on refresh. Open a private roof, try a high five nearby and play the first two moves of chess. Refresh the thread after one minute.
5. **Minutes 8–10.** Race in connected play, send the ghost through Friends & mail and sign out. Ask the second player to try it alone. Leave them alone with the controls for the last minute.

## A reason to return

Try five pairs of friends on the same server. Give one player in each pair a saved drive and show only how to send it. Count how many recipients start a replay unaided, how many finish and how many send back their own attempt without prompting. If fewer than three pairs exchange a return challenge, observe whether they missed the invitation, lost the route or simply preferred another activity. Fix that problem before expanding the streets.

## Known limits

A stylized preset cannot reproduce a face exactly. Lighting, head angle, hair coverage and glasses affect suggestions. The game does not use identity matching. Album and gallery pictures never become public uploads. There is no voice, GPS, public matchmaking, competitive rating or paid economy. Solo sports are compact touch activities. The high five uses paired poses without precise hand contact. Driving replays are approximate and unranked. Phone memory, performance, Android picker behaviour, audio output, recovery after backgrounding and cross-device play require hardware tests. See [release checks](RELEASE.md) and [privacy and security](../SECURITY.md).

## Phone checks for Riverlights

1. Install the update over 0.4 on a test phone. Confirm the saved look is present. Test the Android portrait picker offline with a rotated portrait, a group picture, a large photo and cancellation. No selection should change the saved look before confirmation.
2. Connect two phones to the same server. Create one private room with two accounts. Use headphones. Join Jam on both. Record on the first while only the second plays. Verify the recording indicator on the second, play four drum hits, stop on the first and export to Downloads. Listen in another audio app. Confirm the four hits are audible with no room conversation.
3. With a shared backing loop, test a tempo change, slide across keys and tap multiple fingers at once. Cut one connection during recording. Verify local playback, reconnection status and no permanent orphan loop. Background the app during a take, reopen, cancel Save WAV, then retry. Run a full two-minute take.
4. Check all nine stops, verify the unlock after the sixth different instrument and test small screens in both orientations. Check a low-end device in Battery saver. Run Settings → Clear local data and confirm the in-app take disappears while saved files remain.

## Stage and dance floor checks

1. In practice, try every instrument. Watch the wrist and stick meet each surface. Play two keys with different fingers. Look for missed touches, elbows passing through shirts and hands missing the fretboard on the shortest and tallest avatars.
2. In a three-device room have two musicians join first. The third player joins with Watch & dance. Listen through headphones. Check that both instruments reach the audience. Perform a Bhangra step, change to Clap and tap Encore. Confirm this is visible on both musicians’ screens.
3. Start a repeating beat. Move to the audience and confirm that your part stops for everyone. Return to the stage and listen for your part to resume. Test the camera in portrait and landscape. Tap Expand on the floor, then Shrink to start a take. Record from the audience, stop and export. The WAV contains the instruments. It has no video or crowd sound.
4. Try a six-seat room and repeat on a slower phone with Battery saver. Background for a minute. Watch for old players, dropped notes, delayed motions, heating and reconnect issues. The online server, Android touch latency and hardware performance need real-device trials before release.
